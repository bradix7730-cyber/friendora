// Security for the server: allowed origins, rate limits, and security headers.

// Sites and apps allowed to call the API. The Android app runs from these origins.
const DEFAULT_ORIGINS = ['https://localhost', 'capacitor://localhost', 'http://localhost', 'http://localhost:5173', 'http://localhost:8787'];
const EXTRA = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
const ALLOWED = new Set([...DEFAULT_ORIGINS, ...EXTRA]);

export function corsHeaders(origin) {
  if (!origin || !ALLOWED.has(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    Vary: 'Origin',
  };
}

// Headers added to every response
export const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(self), camera=(self), microphone=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

// Stops scripts from other sites from running in the web app
export const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob:",
  "frame-src https://open.spotify.com https://www.youtube.com https://www.youtube-nocookie.com",
  "connect-src 'self' https://*.onrender.com https://api.open-meteo.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

// Rate limits, per IP address and per time window
const LIMITS = {
  auth: { max: 15, windowMs: 15 * 60 * 1000 },   // log in and sign up
  ai: { max: 30, windowMs: 60 * 1000 },          // AI and AI key checks
  api: { max: 400, windowMs: 60 * 1000 },        // everything else
};
const hits = new Map();

// Render adds the real client address at the end of x-forwarded-for, so the last entry is the one to trust
export function clientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (xff) return String(xff).split(',').pop().trim();
  return req.socket.remoteAddress || 'unknown';
}

export function limitFor(pathname) {
  if (pathname.startsWith('/api/auth/')) return 'auth';
  if (pathname.startsWith('/api/ai/') || pathname === '/api/me/ai-key') return 'ai';
  return 'api';
}

// Returns true if the request is allowed. Counts each request.
export function allowRequest(req, pathname) {
  const kind = limitFor(pathname);
  const { max, windowMs } = LIMITS[kind];
  const key = `${kind}:${clientIp(req)}`;
  const now = Date.now();
  let entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    entry = { count: 0, resetAt: now + windowMs };
    hits.set(key, entry);
  }
  entry.count += 1;
  if (hits.size > 50000) hits.clear(); // keeps memory small
  return entry.count <= max;
}
