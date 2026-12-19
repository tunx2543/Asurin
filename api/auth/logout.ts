import type { IncomingMessage, ServerResponse } from 'node:http';
import { bearerToken, getPool, hashToken, sendJson } from '../../src/server/vercelAuth';

export default async function logout(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const token = bearerToken(req);
  if (token) {
    try {
      await getPool().query(
        'DELETE FROM public.asurin_auth_sessions WHERE token_hash = $1',
        [hashToken(token)],
      );
    } catch {
      sendJson(res, 503, { error: 'ไม่สามารถออกจากระบบได้ในขณะนี้' });
      return;
    }
  }

  sendJson(res, 200, { ok: true });
}
