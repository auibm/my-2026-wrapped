// POST /api/verify — confirms a Checkout session was paid and returns a signed premium token.
import { json, stripe, makeToken, limited } from './_lib.js';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  if (limited(req, 20, 60 * 60 * 1000)) return json({ error: 'rate_limited' }, 429);

  let b;
  try { b = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const id = String(b.session_id || '');
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return json({ error: 'bad_request' }, 400);

  const { ok, data } = await stripe(`checkout/sessions/${id}`);
  if (!ok || data.payment_status !== 'paid') return json({ error: 'not_paid' }, 402);

  return json({ token: await makeToken(id) });
}
