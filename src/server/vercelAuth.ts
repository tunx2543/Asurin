import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Pool, type PoolClient, type QueryResultRow } from 'pg';

type AuthRequest = IncomingMessage & { body?: unknown };
type AuthResponse = ServerResponse<IncomingMessage>;

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_LOGIN_ATTEMPTS = 25;
const MAX_REGISTER_ATTEMPTS = 15;
const attempts = new Map<string, { count: number; resetAt: number }>();

const rawConnectionString = process.env.DATABASE_URL?.trim();
const connectionString = rawConnectionString?.replace(/([?&]sslmode=)require(?=&|$)/i, '$1verify-full');

const globalPool = globalThis as typeof globalThis & { asurinAuthPool?: Pool };
const pool = globalPool.asurinAuthPool ?? (connectionString
  ? new Pool({
      connectionString,
      max: 2,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 8_000,
      keepAlive: true,
      application_name: 'asurin-vercel-auth',
    })
  : null);

if (pool) globalPool.asurinAuthPool = pool;

export function sendJson(res: AuthResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

export function readJsonBody(req: AuthRequest): Record<string, unknown> | null {
  const body = req.body;
  if (typeof body === 'string') {
    try {
      const parsed: unknown = JSON.parse(body);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? parsed as Record<string, unknown>
        : null;
    } catch {
      return null;
    }
  }
  return body && typeof body === 'object' && !Array.isArray(body)
    ? body as Record<string, unknown>
    : null;
}

export function normalizeUsername(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function isValidUsername(value: string): boolean {
  return /^[a-z0-9_]{3,20}$/.test(value);
}

export function requestIp(req: AuthRequest): string {
  const forwardedFor = req.headers['x-forwarded-for'];
  if (typeof forwardedFor === 'string' && forwardedFor.trim()) {
    return forwardedFor.split(',')[0].trim().slice(0, 64);
  }
  if (Array.isArray(forwardedFor) && forwardedFor[0]) {
    return forwardedFor[0].split(',')[0].trim().slice(0, 64);
  }
  return req.socket.remoteAddress?.slice(0, 64) || 'unknown';
}

export function checkRateLimit(scope: string, ip: string, limit: number): boolean {
  const now = Date.now();
  const key = `${scope}:${ip}`;
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function bearerToken(req: AuthRequest): string {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return '';
  const match = header.match(/^Bearer\s+([a-f0-9]{64})$/i);
  return match?.[1] ?? '';
}

function derivePassword(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => {
      if (error) reject(error);
      else resolve(key as Buffer);
    });
  });
}

export async function createPasswordHash(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const key = await derivePassword(password, salt);
  return `${salt}:${key.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 2 || !/^[a-f0-9]{32}$/i.test(parts[0]) || !/^[a-f0-9]{128}$/i.test(parts[1])) {
    return false;
  }
  try {
    const expected = Buffer.from(parts[1], 'hex');
    const actual = await derivePassword(password, parts[0]);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function getPool(): Pool {
  if (!pool) throw new Error('DATABASE_URL is required for authentication.');
  return pool;
}

export async function issueSession(
  client: Pick<PoolClient, 'query'>,
  username: string,
  accountKey: string,
): Promise<string> {
  const token = randomBytes(32).toString('hex');
  await client.query(
    `INSERT INTO public.asurin_auth_sessions (token_hash, username, account_key, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [hashToken(token), username, accountKey, new Date(Date.now() + SESSION_TTL_MS)],
  );
  return token;
}

export interface AccountRow extends QueryResultRow {
  username: string;
  account_key: string;
  password_hash: string;
}
