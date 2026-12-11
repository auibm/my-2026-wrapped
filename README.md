# My 2026 Wrapped

AI writes a shareable year-in-review card. Free tier spreads it; Premium ($2.99) makes money.

- **Free:** Gentle / Spicy / Savage roast, 1 card, 5 cards per hour.
- **Premium:** Unhinged level, bonus 2027 forecast card, unlimited re-rolls (40/hour).

## Stack
Static `index.html` + 3 Vercel Edge Functions in `/api`. No database:
paid users get an HMAC-signed token tied to their Stripe Checkout session.

| Route | Does |
|---|---|
| `POST /api/wrap` | Builds the prompt server-side, calls Claude, returns the card JSON |
| `POST /api/checkout` | Creates a Stripe Checkout session |
| `POST /api/verify` | Confirms payment, returns the premium token |

## Launch in ~15 minutes
1. **Anthropic API key:** console.anthropic.com → API Keys. Set a monthly spend limit (e.g. $50).
2. **Stripe:** dashboard.stripe.com → Product catalog → add product "2026 Wrapped Premium", one-time price $2.99 → copy the `price_...` ID. Copy your secret key from Developers → API keys.
3. **Deploy:** vercel.com → Add New Project → upload this folder (or push it to GitHub and import).
4. **Environment variables** (Project → Settings → Environment Variables) — see `.env.example`.
   `TOKEN_SECRET` = any long random string.
5. Redeploy, then buy Premium once with a Stripe **test** key and card `4242 4242 4242 4242` to check the flow. Switch to live keys.
6. Optional: buy a domain (e.g. `my2026wrapped.com`) and add it in Vercel → Domains. Update `SITE_URL`.

## Cost vs revenue (rough)
Each card is one short Claude Haiku call: a fraction of a cent. 10,000 free cards cost a few dollars.
Stripe takes 2.9% + 30¢, so each $2.99 sale nets about $2.60.
