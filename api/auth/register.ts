import type { IncomingMessage, ServerResponse } from 'node:http';
import { createPasswordHash, getPool, isValidUsername, normalizeUsername, checkRateLimit, requestIp, readJsonBody, sendJson, issueSession } from '../../src/server/vercelAuth';

export default async function register(req: IncomingMessage & { body?: unknown }, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  if (!checkRateLimit('register', requestIp(req), 15)) {
    sendJson(res, 429, { error: 'ลองใหม่อีกครั้งในอีกสักครู่' });
    return;
  }

  const body = readJsonBody(req);
  const username = normalizeUsername(body?.username);
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!isValidUsername(username)) {
    sendJson(res, 400, { error: 'ไอดีต้องใช้ตัวอักษรภาษาอังกฤษพิมพ์เล็ก ตัวเลข หรือ _ ความยาว 3-20 ตัว' });
    return;
  }
  if (password.length < 6 || password.length > 64) {
    sendJson(res, 400, { error: 'รหัสผ่านต้องมีความยาว 6-64 ตัวอักษร' });
    return;
  }

  let client;
  try {
    client = await getPool().connect();
    await client.query('BEGIN');
    const passwordHash = await createPasswordHash(password);
    const accountKey = `usr_${username}`;
    const inserted = await client.query<{ username: string }>(
      `INSERT INTO public.asurin_accounts (username, account_key, password_hash, created_at, last_login_at)
       VALUES ($1, $2, $3, $4, $4)
       ON CONFLICT DO NOTHING
       RETURNING username`,
      [username, accountKey, passwordHash, Date.now()],
    );

    if (!inserted.rowCount) {
      await client.query('ROLLBACK');
      sendJson(res, 409, { error: 'ไอดีนี้ถูกใช้งานแล้ว กรุณาเลือกไอดีอื่น' });
      return;
    }

    const token = await issueSession(client, username, accountKey);
    await client.query('COMMIT');
    sendJson(res, 200, {
      ok: true,
      token,
      user: { username, accountKey },
      migratedCount: 0,
    });
  } catch {
    if (client) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // Transaction may already be closed.
      }
    }
    sendJson(res, 503, { error: 'ไม่สามารถบันทึกบัญชีได้ในขณะนี้ กรุณาลองอีกครั้ง' });
  } finally {
    client?.release();
  }
}
