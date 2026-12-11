// POST /api/checkout — creates a Stripe Checkout session and returns its URL.
import { json, stripe, limited } from './_lib.js';

export const config = { runtime: 'edge' };

export default async function handler(req) {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  if (limited(req, 20, 60 * 60 * 1000)) return json({ error: 'rate_limited' }, 429);

  const origin = process.env.SITE_URL || new URL(req.url).origin;
  const { ok, data } = await stripe('checkout/sessions', {
    method: 'POST',
    form: {
      mode: 'payment',
      'line_items[0][price]': process.env.STRIPE_PRICE_ID,
      'line_items[0][quantity]': '1',
      success_url: `${origin}/?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/`,
      allow_promotion_codes: 'true',
    },
  });
  if (!ok || !data.url) return json({ error: 'stripe' }, 502);
  return json({ url: data.url });
}
