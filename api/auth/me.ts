import type { IncomingMessage, ServerResponse } from 'node:http';
import { bearerToken, getPool, hashToken, sendJson } from '../../src/server/vercelAuth';

export default async function me(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const token = bearerToken(req);
  if (!token) {
    sendJson(res, 401, { error: 'Unauthorized' });
    return;
  }

  try {
    const result = await getPool().query<{ username: string; account_key: string }>(
      `SELECT username, account_key
       FROM public.asurin_auth_sessions
       WHERE token_hash = $1 AND expires_at > now()
       LIMIT 1`,
      [hashToken(token)],
    );
    const session = result.rows[0];
    if (!session) {
      sendJson(res, 401, { error: 'Unauthorized' });
      return;
    }
    sendJson(res, 200, {
      ok: true,
      user: { username: session.username, accountKey: session.account_key },
    });
  } catch {
    sendJson(res, 503, { error: 'ไม่สามารถตรวจสอบบัญชีได้ในขณะนี้ กรุณาลองอีกครั้ง' });
  }
}
