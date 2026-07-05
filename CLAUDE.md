# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Deploy Commands

```bash
# Deploy both (Pages = public assets only, then the Worker)
bash deploy.sh
```

`deploy.sh` stages an allowlisted copy of the public files and deploys that to Pages,
then deploys the Worker. **Do NOT run `wrangler pages deploy .`** — it publishes the
whole directory (worker.js, wrangler.toml with promo codes + KV IDs, archive/, dotfiles,
internal docs). `.assetsignore` is NOT honored by `wrangler pages deploy .`, so the
staging allowlist in `deploy.sh` is the real safeguard.

Individual steps if needed:

```bash
# Backend Worker only (api.sumitype.com)
npx wrangler deploy
```

No build step. Pure static files + a single Cloudflare Worker.

## Architecture

**Frontend**: Static HTML/CSS/JS. No framework, no bundler. ES6 modules only.

```
/               ← Japanese (root, existing URLs preserved)
/en/            ← English
/ko/            ← Korean
```

Each language folder is self-contained: `index.html`, `data.js`, `main.js`. CSS is shared via `../style.css`.

**Backend**: Single Cloudflare Worker (`worker.js`) deployed to `api.sumitype.com`.

KV namespace `REPORTS` stores: diagnostic payloads (1h TTL for checkout), report JSON (90d TTL), survey responses (365d TTL), email status.

Secrets set via `wrangler secret put`: `STRIPE_SECRET_KEY`, `CLAUDE_API_KEY`, `RESEND_API_KEY`.

## Data Flow

**Quiz → Result (client-side, no server):**
1. User selects MBTI + optional age
2. 35 questions answered on Likert 1-5 scale with 20s timer; 4 phase breaks auto-inserted
3. Each answer updates `scores{}` (8 axes: nature/urban/roots/quiet/social/future/stable/fluid)
4. MBTI bias applied at 20% weight at the end (`MBTI_BIAS` in main.js)
5. Cosine similarity against 8 `TYPES` determines result; "harmony" type has special SD-based dampening
6. Result encoded as Base62 ~9-char code for sharing

**Report Generation (server-side):**
- Free path: survey modal → promo code `PREVIEW` → `/verify` → Claude generates report
- Paid path: `/create-checkout` (Stripe) → payment → success_url → `/verify` with session_id
- `/verify` calls `generateReport(diagnostic, apiKey)` which sends to Claude Haiku
- If email provided: report generated async via `ctx.waitUntil()`, polled via `/email-status/{id}`, sent via Resend
- Report stored in KV, accessed via URL hash `#report=ID`

**Multi-language reports**: `diagnostic.lang` field (`'en'`/`'ko'`/`'ja'`) sent from frontend controls which prompt template `generateReport()` uses in worker.js.

## Key Files

| File | Role |
|------|------|
| `data.js` | All quiz content: QUESTIONS(35), TYPES(8), COMBO(32), CITIES(19), DNA_LABELS(120), CATS(8) |
| `main.js` | Full app logic: quiz engine, scoring, result rendering, payment, report polling |
| `worker.js` | API: Stripe checkout, report generation (Claude), email delivery (Resend), KV storage |
| `style.css` | Single shared stylesheet using CSS custom properties (`--font-disp`, `--font-body`, etc.) |
| `en/data.js`, `ko/data.js` | Translated content only; structure identical to root `data.js` |
| `en/main.js`, `ko/main.js` | Identical logic to root `main.js` with `lang: 'en'/'ko'` added to `buildDiagnosticPayload()` |

## Font Override Pattern

`en/index.html` overrides CSS variables after loading shared stylesheet:
```html
<link rel="stylesheet" href="../style.css">
<style>:root{--font-disp:'Playfair Display',serif;--font-body:'Inter',sans-serif;}</style>
```
`ko/index.html` uses Noto Sans KR via the same pattern.
