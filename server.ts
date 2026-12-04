import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral fallback signing key when ADMIN_SESSION_SECRET is not provided via env
const SESSION_SIGNING_KEY: Buffer = process.env.ADMIN_SESSION_SECRET?.trim()
  ? crypto.createHash('sha256').update(process.env.ADMIN_SESSION_SECRET.trim()).digest()
  : crypto.randomBytes(32);

const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_ATTEMPTS = 10;

const USERNAME_PATTERN = /^[a-zA-Z0-9._-]+$/;

interface ClaimedAdminRecord {
  username: string;
  saltHex: string;
  hashHex: string;
  claimedAt: number;
}

interface SessionPayload {
  sub: string;
  role: 'admin_portal';
  jti: string;
  iat: number;
  exp: number;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

// In-memory preview fallback credential (always overridden when ADMIN_USERNAME & ADMIN_PASSWORD are set in env)
let claimedAdmin: ClaimedAdminRecord | null = null;
let claimInFlight = false;

// Server-side token revocation map (jti -> exp timestamp)
const revokedTokens = new Map<string, number>();

// Per-IP rate limiter for admin login/claim endpoints
const rateBuckets = new Map<string, RateBucket>();

function getEnvCredentials(): { username: string; password: string } | null {
  const username = (process.env.ADMIN_USERNAME ?? '').trim();
  const password = process.env.ADMIN_PASSWORD ?? '';
  if (!username || !password) {
    return null;
  }
  return { username, password };
}

function getAuthMode(): 'env' | 'claimed' | 'unclaimed' {
  if (getEnvCredentials()) return 'env';
  if (claimedAdmin) return 'claimed';
  return 'unclaimed';
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashPasswordScrypt(password: string, saltHex: string): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(
      password,
      Buffer.from(saltHex, 'hex'),
      64,
      { N: 16384, r: 8, p: 1 },
      (err, derivedKey) => {
        if (err) return reject(err);
        resolve(derivedKey.toString('hex'));
      },
    );
  });
}

function signSessionToken(username: string): { token: string; expiresAt: number } {
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  const payload: SessionPayload = {
    sub: username,
    role: 'admin_portal',
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: expiresAt,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encodedPayload)
    .digest('base64url');
  return { token: `${encodedPayload}.${signature}`, expiresAt };
}

function pruneRevokedTokens(): void {
  const now = Date.now();
  for (const [jti, exp] of revokedTokens.entries()) {
    if (exp <= now) {
      revokedTokens.delete(jti);
    }
  }
}

function verifySessionToken(token: string): SessionPayload | null {
  if (!token || typeof token !== 'string' || token.length > 2048) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, receivedSig] = parts;
  if (!encodedPayload || !receivedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encodedPayload)
    .digest('base64url');

  const sigBufA = Buffer.from(receivedSig, 'utf8');
  const sigBufB = Buffer.from(expectedSig, 'utf8');
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const raw = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as Partial<SessionPayload>;
    if (
      typeof parsed.sub !== 'string' ||
      parsed.role !== 'admin_portal' ||
      typeof parsed.jti !== 'string' ||
      typeof parsed.exp !== 'number' ||
      typeof parsed.iat !== 'number'
    ) {
      return null;
    }
    if (parsed.exp <= Date.now()) return null;
    pruneRevokedTokens();
    if (revokedTokens.has(parsed.jti)) return null;
    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function consumeRateLimit(req: Request): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (rateBuckets.size > 500) {
    for (const [key, bucket] of rateBuckets.entries()) {
      if (bucket.resetAt <= now) rateBuckets.delete(key);
    }
  }
  const key = getClientKey(req);
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= RATE_LIMIT_MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function clearRateLimit(req: Request): void {
  rateBuckets.delete(getClientKey(req));
}

function validateUsername(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length < 3 || trimmed.length > 48) return null;
  if (!USERNAME_PATTERN.test(trimmed)) return null;
  return trimmed;
}

function validatePassword(value: unknown, minLen: number): string | null {
  if (typeof value !== 'string') return null;
  if (value.length < minLen || value.length > 128) return null;
  return value;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Minimal safe headers (no X-Frame-Options so AI Studio preview iframe works;
  // allow-popups ensures Firebase Google signInWithPopup communicates cleanly on public URLs)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  // Never cache admin auth API responses
  app.use('/api/admin', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // Check admin portal configuration mode & verify optional Bearer token
  app.get('/api/admin/status', (req: Request, res: Response) => {
    const mode = getAuthMode();
    const token = extractBearerToken(req);
    const session = token ? verifySessionToken(token) : null;

    if (session) {
      // Ensure token still matches configured env username if env vars are active
      const envCreds = getEnvCredentials();
      if (envCreds && !timingSafeTextEqual(session.sub.toLowerCase(), envCreds.username.toLowerCase())) {
        res.json({ mode, authenticated: false, username: null, expiresAt: null });
        return;
      }
      res.json({
        mode,
        authenticated: true,
        username: session.sub,
        expiresAt: session.exp,
      });
      return;
    }

    res.json({ mode, authenticated: false, username: null, expiresAt: null });
  });

  // One-time atomic first-run admin credential claim (locked once env vars are set or already claimed)
  app.post('/api/admin/claim', async (req: Request, res: Response) => {
    const limitCheck = consumeRateLimit(req);
    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', String(limitCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: 'Too many attempts. Please wait a few minutes before trying again.',
      });
      return;
    }

    if (getEnvCredentials() || claimedAdmin || claimInFlight) {
      res.status(409).json({
        ok: false,
        error: 'Admin credentials are already configured. Please sign in instead.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const username = validateUsername(body.username);
    const password = validatePassword(body.password, 6);

    if (!username) {
      res.status(400).json({
        ok: false,
        error: 'Username must be 3–48 characters using letters, numbers, dots, underscores, or hyphens.',
      });
      return;
    }
    if (!password) {
      res.status(400).json({
        ok: false,
        error: 'Password must be between 6 and 128 characters.',
      });
      return;
    }

    claimInFlight = true;
    try {
      const saltHex = crypto.randomBytes(16).toString('hex');
      const hashHex = await hashPasswordScrypt(password, saltHex);

      // Re-check atomically after async scrypt
      if (getEnvCredentials() || claimedAdmin) {
        res.status(409).json({
          ok: false,
          error: 'Admin credentials are already configured. Please sign in instead.',
        });
        return;
      }

      claimedAdmin = {
        username,
        saltHex,
        hashHex,
        claimedAt: Date.now(),
      };

      clearRateLimit(req);
      const { token, expiresAt } = signSessionToken(username);
      res.status(201).json({
        ok: true,
        mode: 'claimed',
        username,
        token,
        expiresAt,
      });
    } catch {
      res.status(500).json({
        ok: false,
        error: 'Unable to initialize admin credentials right now. Please try again.',
      });
    } finally {
      claimInFlight = false;
    }
  });

  // Server-side admin username & password verification
  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const limitCheck = consumeRateLimit(req);
    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', String(limitCheck.retryAfterSec));
      res.status(429).json({
        ok: false,
        error: 'Too many sign-in attempts. Please wait a few minutes and try again.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const username = validateUsername(body.username);
    const password = validatePassword(body.password, 1);

    if (!username || !password) {
      res.status(400).json({
        ok: false,
        error: 'Please enter a valid admin username and password.',
      });
      return;
    }

    const envCreds = getEnvCredentials();
    if (envCreds) {
      const userMatch = timingSafeTextEqual(
        username.toLowerCase(),
        envCreds.username.toLowerCase(),
      );
      const passMatch = timingSafeTextEqual(password, envCreds.password);
      if (!userMatch || !passMatch) {
        res.status(401).json({ ok: false, error: 'Invalid admin username or password.' });
        return;
      }
      clearRateLimit(req);
      const { token, expiresAt } = signSessionToken(envCreds.username);
      res.json({ ok: true, mode: 'env', username: envCreds.username, token, expiresAt });
      return;
    }

    if (claimedAdmin) {
      const userMatch = timingSafeTextEqual(
        username.toLowerCase(),
        claimedAdmin.username.toLowerCase(),
      );
      try {
        const derivedHex = await hashPasswordScrypt(password, claimedAdmin.saltHex);
        const passMatch = timingSafeTextEqual(derivedHex, claimedAdmin.hashHex);
        if (!userMatch || !passMatch) {
          res.status(401).json({ ok: false, error: 'Invalid admin username or password.' });
          return;
        }
        clearRateLimit(req);
        const { token, expiresAt } = signSessionToken(claimedAdmin.username);
        res.json({
          ok: true,
          mode: 'claimed',
          username: claimedAdmin.username,
          token,
          expiresAt,
        });
        return;
      } catch {
        res.status(500).json({ ok: false, error: 'Authentication verification failed.' });
        return;
      }
    }

    res.status(409).json({
      ok: false,
      mode: 'unclaimed',
      error: 'Admin portal credentials have not been set up yet. Complete first-run setup below.',
    });
  });

  // Server-side token revocation on logout
  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) {
      const session = verifySessionToken(token);
      if (session) {
        revokedTokens.set(session.jti, session.exp);
      }
    }
    res.json({ ok: true });
  });

  // Mount Vite dev middleware or serve built SPA assets in production
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Application build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Noor Makeover Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
