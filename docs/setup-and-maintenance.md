# Mark My Word — Setup & Maintenance

Plain-language reference for how this app is wired and how to fix it when something breaks.
App: **Mark My Word** (Bible reading tracker). Live at https://mark-my-word.netlify.app

---

## The stack in one breath

A static site (one big `www/index.html`) hosted on **Netlify**, with two small Netlify **Functions** for server-side jobs. User login + cloud identity run on **Supabase**. Login emails (magic links) are sent through **Resend**. AI features call **Claude** (Haiku) through a Netlify function so the API key stays hidden.

Reading data (logs, journal, plans, notes) lives in the browser's localStorage per device. Supabase currently only stores login + display name.

---

## Hosting & deploy (Netlify)

- Site name: **mark-my-word** · ID `18b848d0-c615-4f94-8b97-9791549c351e`
- Admin: https://app.netlify.com/projects/mark-my-word
- **Deploy command:** `netlify deploy --prod --dir=www --functions=netlify/functions`
  - Not git-connected. You ship with the CLI. (Never auto-deploy — only on request.)
- Functions live in `netlify/functions/`:
  - `ai-proxy.js` — hides the Claude API key, runs AI features
  - `keep-supabase-alive.js` — daily ping so Supabase never auto-pauses
- Netlify env vars (Site settings → Environment): `ANTHROPIC_API_KEY` (set for production)
- Function timeout on this site is ~15–26s (not the old 10s), which matters for AI calls.

---

## Login & identity (Supabase)

- Project: **mark-my-word** · ref `ynptpibjuzmjfqfhhiud` · region us-west-1
- URL: `https://ynptpibjuzmjfqfhhiud.supabase.co`
- Anon (publishable) key: `sb_publishable_GFbNEeWnj_fhe-SEOniC5g_oir0OGnb` — **public-safe by design**, lives in `www/supabase-config.js` and `.env`
- Login method: **magic link** (`signInWithOtp`), redirect back to `https://mark-my-word.netlify.app`

### The pause trap (caused the original "login broken")
Free Supabase projects **auto-pause after ~7 days of no activity**. A paused project's auth API is unreachable, so magic links silently fail for everyone.
- Symptom check: hit `https://ynptpibjuzmjfqfhhiud.supabase.co/auth/v1/health`. Paused returns "Project paused" / won't resolve.
- Fix: Supabase dashboard → Restore.
- Prevention: `keep-supabase-alive.js` pings it daily (scheduled `@daily` in `netlify.toml`). As long as that function runs, it won't pause again.

### Email rate limit
With custom SMTP on, Supabase's harsh built-in email cap (a few/hour) is gone. A softer auth limit remains, currently **25 emails/hour**. To raise it: Supabase → **Authentication → Rate Limits** → "Rate limit for sending emails." For a handful of users this is never hit.

---

## Login emails (Resend)

Supabase doesn't send magic-link emails itself well (built-in service is rate-limited and spammy). It's wired to **Resend** via custom SMTP.

### Supabase SMTP settings (Authentication → Emails → SMTP)
| Field | Value |
|-------|-------|
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | a Resend **full-access** API key (NOT the send-only/domain-scoped one) |
| Sender email | `support@marygoesglobal.com` |
| Sender name | Mark My Word |

**Key gotcha:** the SMTP password must be a Resend **full-access** key. A send-only or domain-scoped key throws `550 The associated domain with your API key is not verified`. The old `re_SZr8…` key was send-only — replaced with a full-access key.

### Resend account
- Verified sending domain: **marygoesglobal.com**
- Free tier limits: ~100 emails/day, 3,000/month (plenty for auth)
- Do **not** enable Resend "Receiving" — it adds MX records that would fight your email forwarding.

---

## DNS (Namecheap — marygoesglobal.com → Advanced DNS)

Records added to authorize Resend to send as the domain:

| Type | Host | Value | Priority |
|------|------|-------|----------|
| TXT | `resend._domainkey` | `p=MIGfMA0GCSq…wIDAQAB` (DKIM, from Resend) | — |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` (SPF) | — |
| MX | `send` | `feedback-smtp.us-east-1.amazonses.com` | 10 |

Leave the existing apex (`@`) `eforward1/eforward2.registrar-servers.com` MX records alone — those run marygoesglobal.com email forwarding and are separate from Resend's `send.` subdomain.

---

## AI features (Claude)

- All AI runs through `netlify/functions/ai-proxy.js` → Claude **Haiku** (`claude-haiku-4-5`). The `ANTHROPIC_API_KEY` never reaches the browser.
- Per-session daily limit: 10 calls. Token cap: 8000.
- **AI-assisted plans** use a two-step flow: first generate lightweight proposals to compare (fast, ~3s), then generate full lesson/day detail only for the plan the user picks (~12s). This keeps every call within the Netlify function timeout — the old single-call approach generated all plans at full detail and timed out / got truncated.
- Truncated JSON responses are salvaged by `parsePlanProposals()` so a cut-off reply still yields usable plans.

---

## How to debug

- **Magic-link / email failures:** use the Supabase auth logs (dashboard → Logs → Auth, or the Supabase MCP `get_logs` service=auth). The `gomail: ... 550 ...` line names the exact cause.
- **AI failures:** Netlify function logs (app.netlify.com → mark-my-word → Logs → Functions).
- **Login down across the board:** check Supabase isn't paused first.

---

## What was fixed (2026-05-30)

1. Supabase project was **paused** → restored; added `keep-supabase-alive.js` daily ping so it won't recur.
2. **AI-assisted plans** timed out / truncated for multi-plan requests → rewrote as two-step generation + added a salvage JSON parser; raised proxy token cap 2000 → 8000.
3. **Magic-link login** failed at the email step:
   - Resend domain `marygoesglobal.com` was never verified → verified it (DKIM + SPF + MX in Namecheap).
   - DNS MX/SPF values were swapped → corrected.
   - Supabase SMTP used a send-only Resend key → replaced with a full-access key.
   - Result: magic link confirmed sending (auth log `/otp` returns 200).
