// Shared helpers. Files starting with "_" are not exposed as routes by Vercel.
const enc = new TextEncoder();

async function hmac(data) {
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(process.env.TOKEN_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/[+/=]/g, c => ({ '+': '-', '/': '_', '=': '' }[c]));
}

// Token = "<stripe session id>.<hmac>". Stateless: no database needed.
export async function makeToken(sessionId) {
  return `${sessionId}.${await hmac(sessionId)}`;
}

export async function checkToken(token) {
  if (typeof token !== 'string' || token.length > 400) return false;
  const i = token.lastIndexOf('.');
  if (i < 1) return false;
  const expected = await hmac(token.slice(0, i));
  const got = token.slice(i + 1);
  if (expected.length !== got.length) return false;
  let diff = 0;
  for (let k = 0; k < got.length; k++) diff |= expected.charCodeAt(k) ^ got.charCodeAt(k);
  return diff === 0;
}

export function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}

export async function stripe(path, { method = 'GET', form } = {}) {
  const r = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: {
      authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      ...(form ? { 'content-type': 'application/x-www-form-urlencoded' } : {}),
    },
    body: form ? new URLSearchParams(form) : undefined,
  });
  return { ok: r.ok, data: await r.json() };
}

// Simple per-IP limiter (per edge instance). Good enough to stop casual abuse.
const hits = new Map();
export function limited(req, limit, windowMs) {
  const ip = (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim();
  const now = Date.now();
  const rec = (hits.get(ip) || []).filter(t => now - t < windowMs);
  if (rec.length >= limit) return true;
  rec.push(now);
  hits.set(ip, rec);
  if (hits.size > 5000) hits.clear();
  return false;
}
