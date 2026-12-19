import type { IncomingMessage, ServerResponse } from 'node:http';
import { getPool, isValidUsername, normalizeUsername, checkRateLimit, requestIp, readJsonBody, sendJson, verifyPassword, issueSession, type AccountRow } from '../../src/server/vercelAuth';

export default async function login(req: IncomingMessage & { body?: unknown }, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  if (!checkRateLimit('login', requestIp(req), 25)) {
    sendJson(res, 429, { error: 'พยายามเข้าสู่ระบบบ่อยเกินไป กรุณารอสักครู่' });
    return;
  }

  const body = readJsonBody(req);
  const username = normalizeUsername(body?.username);
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!isValidUsername(username) || password.length < 1 || password.length > 64) {
    sendJson(res, 400, { error: 'ไอดีหรือรหัสผ่านไม่ถูกต้อง' });
    return;
  }

  let client;
  try {
    client = await getPool().connect();
    const result = await client.query<AccountRow>(
      `SELECT username, account_key, password_hash
       FROM public.asurin_accounts
       WHERE username = $1
       LIMIT 1`,
      [username],
    );
    const account = result.rows[0];
    if (!account || !(await verifyPassword(password, account.password_hash))) {
      sendJson(res, 401, { error: 'ไอดีหรือรหัสผ่านไม่ถูกต้อง' });
      return;
    }

    await client.query(
      'UPDATE public.asurin_accounts SET last_login_at = $2 WHERE username = $1',
      [account.username, Date.now()],
    );
    const token = await issueSession(client, account.username, account.account_key);
    sendJson(res, 200, {
      ok: true,
      token,
      user: { username: account.username, accountKey: account.account_key },
    });
  } catch {
    sendJson(res, 503, { error: 'ไม่สามารถตรวจสอบบัญชีได้ในขณะนี้ กรุณาลองอีกครั้ง' });
  } finally {
    client?.release();
  }
}
