# Backend: analytics, contact form and admin dashboard

This guide covers the server side of the portfolio: how it is built, how to set up Supabase, Resend and Vercel, the API reference, and how to test it.

## Overview

| Feature | How it works |
|---|---|
| Visitor analytics | `AnalyticsTracker` (client) sends one page view per path per 30 minutes to `POST /api/analytics`. The server classifies the device from the User-Agent, keeps only the referrer's hostname, and stores the row in `visitor_logs`. No IP address, cookie or personal data is stored. |
| Contact form | `ContactForm` validates in the browser, then `POST /api/contact` validates again, checks the honeypot and fill time, rate-limits, removes duplicates, saves to `contact_requests`, and only **then** sends the Resend email (in `after()`, so it never blocks or loses the saved request). |
| Admin dashboard | `/admin` (overview) and `/admin/enquiries`. `src/proxy.ts` redirects anyone who is not a signed-in admin to `/admin/login`, and every `/api/admin/*` handler checks the session again with `requireAdmin()`. |

Visitors never sign in. Only `/admin` needs a login.

### Security model

- **Two Supabase keys, both server-only.** No `NEXT_PUBLIC_` Supabase variable exists, so nothing reaches the browser bundle. Modules that read secrets import `server-only`, which makes the build fail if they are imported from client code.
- **Public writes go only through validated APIs.** `anon` and `authenticated` have no table privileges on `visitor_logs`, `contact_requests` or `rate_limits`, and `EXECUTE` on the write functions (`record_page_view`, `submit_contact_request`, `hit_rate_limit`) is granted only to `service_role`, which the API routes use after validating input.
- **Admin reads go through RLS.** Admin routes use the signed-in user's session, not the service role. Row Level Security policies allow `select`/`update`/`delete` only when `public.is_admin()` is true (the user is in `admin_users`), and `authenticated` can update only the `status` column. If the API check were somehow bypassed, the database would still refuse.
- **Session cookies** are HttpOnly, `SameSite=Lax`, `Secure` in production, and expire after 7 days. Mutating admin endpoints also reject cross-origin requests (`Origin` check).
- **Rate limits** (per IP, fixed window, stored in Postgres so they work across serverless instances): contact form 5 per hour, analytics 60 per minute, admin sign-in 10 per 15 minutes. IPs are stored only as an HMAC with `RATE_LIMIT_SECRET` and are deleted after a day. The client IP comes from `x-real-ip` / `x-forwarded-for`, which Vercel overwrites with the real address. If you ever self-host, run the app behind a reverse proxy that overwrites these headers too; otherwise clients could set them and bypass the limits.
- **Spam protection:** a hidden honeypot field (bots get a fake success and nothing is saved), a minimum fill time of 3 seconds, no more than 3 links in a message, no links in the name or subject, and silent de-duplication of identical submissions within 10 minutes.
- **Output safety:** React escapes everything in the dashboard, the email template HTML-escapes every value, and the CSV export neutralises spreadsheet formulas (`=`, `+`, `-`, `@`).
- **Privacy:** tracking is skipped for Do Not Track / Global Privacy Control, known bots and automated browsers, `/admin`, and any browser that ticks "Exclude this browser from analytics" in the admin header (set automatically when you sign in).

## Environment variables

Copy `.env.example` to `.env.local` for local development. Set the same keys in Vercel for production.

| Variable | Required | Exposed to browser | Purpose |
|---|---|---|---|
| `SUPABASE_URL` | Yes | No | Your project URL, `https://<ref>.supabase.co`. |
| `SUPABASE_ANON_KEY` | Yes | No | The anon / publishable key. Used only for admin sign-in and session checks; RLS limits what it can see. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | No | The service_role / secret key. Bypasses RLS; used only by the public write APIs after validation. **Never share it.** |
| `RATE_LIMIT_SECRET` | Yes | No | Random string of 32+ characters used to hash IPs. Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. |
| `RESEND_API_KEY` | For email | No | Resend API key with "Sending access". |
| `CONTACT_FROM_EMAIL` | For email | No | Sender, e.g. `Portfolio <contact@your-domain.com>` on a domain verified in Resend. |
| `CONTACT_TO_EMAIL` | For email | No | Where notifications go. Comma-separate several addresses. |
| `ANALYTICS_TIME_ZONE` | No | No | IANA zone name (`Area/City`, e.g. `Asia/Kolkata`, or `UTC`) for "today" / 7 / 30-day figures and daily buckets. Abbreviations like `IST` and offsets like `+05:30` are rejected because Postgres reads them differently; invalid values fall back to `Asia/Kolkata`. |
| `NEXT_PUBLIC_SITE_URL` | No | Yes | Custom domain, if you add one. Also used for the dashboard link in emails. |

If the Supabase variables or `RATE_LIMIT_SECRET` are missing, the APIs answer `503` with a friendly message and the portfolio itself keeps working. If the Resend variables are missing, enquiries are still saved and marked "Email notification failed" in the dashboard.

## Supabase setup

1. Create a project at [supabase.com](https://supabase.com). Any region works; the one closest to your Vercel region is best.
2. **Run the migration.** Open **SQL Editor → New query**, paste the whole of `supabase/migrations/20261208000000_portfolio_backend.sql`, and click **Run**. It creates the tables, indexes, RLS policies, grants and functions. It is safe to run again.
   - With the Supabase CLI instead: `supabase link --project-ref <ref>` then `supabase db push`.
3. **Create your admin user.** Go to **Authentication → Users → Add user → Create new user**, enter your email and a strong password, and tick **Auto Confirm User**.
4. **Grant admin access.** In the SQL Editor, open `supabase/scripts/add_admin.sql`, replace `you@example.com` with that email, and run it. The final `select` lists everyone with admin access.
   - Add more admins later by repeating steps 3–4. Remove one with `supabase/scripts/remove_admin.sql`.
5. **Recommended hardening:** in **Authentication → Sign In / Providers**, turn off **Allow new users to sign up**. Sign-ups could never reach the dashboard (they are not in `admin_users`), but there is no reason to allow them.
6. Copy the keys from **Project Settings → API** into your environment variables (`SUPABASE_URL`, the anon/publishable key, and the service_role/secret key).

### Data retention

Visitor logs are kept indefinitely. To delete old analytics, edit the interval in `supabase/scripts/purge_visitor_logs.sql` (default 12 months) and run it in the SQL Editor. To preview first, run `select count(*) from public.visitor_logs where visited_at < now() - interval '12 months';`.

## Resend setup

1. Create an account at [resend.com](https://resend.com) and go to **Domains → Add domain**.
2. Add the DNS records Resend shows (SPF/DKIM, optionally DMARC) at your domain registrar and wait until the domain shows **Verified**.
3. Go to **API Keys → Create API key** with **Sending access** (optionally limited to that domain). Put it in `RESEND_API_KEY`.
4. Set `CONTACT_FROM_EMAIL` to an address on the verified domain, e.g. `Portfolio <contact@your-domain.com>`, and `CONTACT_TO_EMAIL` to the inbox where you want enquiries.

**No domain yet?** Use `CONTACT_FROM_EMAIL=Portfolio <onboarding@resend.dev>`. Resend then only delivers to the email address of your own Resend account, so set `CONTACT_TO_EMAIL` to that address.

Every notification sets **Reply-To** to the visitor's email, so replying in your mail client goes straight to them. Each send uses the enquiry ID as an idempotency key, so a retry never sends a duplicate email.

## Vercel deployment

1. Push the branch to GitHub. The project is already a Next.js app, so Vercel detects it with no extra config. The API routes deploy as Vercel Functions automatically.
2. In **Vercel → Project → Settings → Environment Variables**, add every variable from the table above for **Production** (and **Preview** if you want previews to work). Mark the keys as **Sensitive**.
3. Redeploy so the new variables take effect.
4. Check the deployment:
   - Load the site, then confirm a row appears in `visitor_logs` (Supabase → Table Editor). Use a normal browser window, because ad blockers, Do Not Track/GPC and the admin opt-out all skip tracking.
   - Submit the contact form and confirm the row in `contact_requests` and the email.
   - Visit `/admin`, which should redirect to `/admin/login`, then sign in.

`robots.txt` disallows `/admin` and `/api/`, admin pages send `noindex`, and the proxy adds `Cache-Control: private, no-store` and `X-Frame-Options: DENY` to every admin page.

## API reference

All endpoints accept and return JSON. Errors always have the shape:

```json
{ "ok": false, "error": { "code": "validation_failed", "message": "Readable message", "fields": { "email": "…" }, "retryAfterSeconds": 120 } }
```

`fields` appears only on validation errors and `retryAfterSeconds` only on `429`. Rate-limited responses also send a `Retry-After` header. Requests whose `Origin` header names another site get `403 forbidden_origin`.

### Public

#### `POST /api/analytics`

Records a page view. The response is always `204 No Content` unless the payload is invalid or the client is rate-limited.

```json
{ "visitorId": "3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a4b", "path": "/", "referrer": "https://www.google.com/" }
```

| Field | Rules |
|---|---|
| `visitorId` | Random UUID kept in the browser's `localStorage`. |
| `path` | Must start with `/`. The query string and hash are removed. `/admin`, `/api` and `/_next` are ignored. Max 512 characters. |
| `referrer` | Optional. Only the hostname is stored (`google.com`). Same-site referrers are dropped. |

Responses: `204` recorded, ignored (bot, DNT/GPC) or a duplicate within 30 minutes · `400` invalid payload · `413`/`415` body too large or not JSON · `429` more than 60 per minute · `503` not configured.

#### `POST /api/contact`

```json
{
  "name": "Asha Rao",
  "email": "asha@example.com",
  "phone": "+91 98765 43210",
  "subject": "Frontend role",
  "message": "Hello…",
  "website": "",
  "elapsedMs": 8421
}
```

| Field | Rules |
|---|---|
| `name` | Required, 2–100 characters, must contain a letter, no links. |
| `email` | Required, valid address, max 254 characters. Used as Reply-To. |
| `phone` | Optional. Digits, spaces, `+ ( ) - .`; 7–15 digits; `+` only at the start. |
| `subject` | Optional, max 150 characters, no links. |
| `message` | Optional. If given: 10–5000 characters, at most 3 links. |
| `website` | Honeypot. Must be empty; if it is filled, the API replies with success and saves nothing. |
| `elapsedMs` | Milliseconds since the form was shown. Under 3000 gives `422 too_fast`. |

All text is Unicode-normalised, and control characters, zero-width and bidi-override characters are removed. Line breaks are allowed only in the message.

Responses: `201 { ok: true, message }` saved (or a silently ignored duplicate/bot) · `422 validation_failed` with `fields` · `422 too_fast` · `429 rate_limited` (5 per hour per IP) · `413`/`415` · `503`/`500` server or configuration problem.

### Admin (session cookie required)

Each of these returns `401 unauthorized` with no or an expired session, and `403 forbidden` for a signed-in user who is not in `admin_users`.

| Method & path | Body / query | Success |
|---|---|---|
| `POST /api/admin/session` | `{ "email", "password" }` | `200 { session: { email } }` and sets the HttpOnly session cookies. Wrong credentials and non-admin accounts both get `401 invalid_credentials`. Limited to 10 attempts per 15 minutes. |
| `GET /api/admin/session` | none | `200 { session: { email } }` |
| `DELETE /api/admin/session` | none | `200` and clears the cookies |
| `GET /api/admin/analytics` | `?days=7\|30\|90` (default 30) | `200 { summary }`: totals, today / last 7 / last 30 days unique visitors, daily series, devices, top 10 pages, top 10 referrers |
| `GET /api/admin/contacts` | `?page=1&pageSize=20&status=new\|contacted\|completed&search=text` (`pageSize` max 100, `search` max 100 chars) | `200 { result: { rows, total, page, pageSize } }`, newest first |
| `PATCH /api/admin/contacts/:id` | `{ "status": "new" \| "contacted" \| "completed" }` | `200 { contact: { id, status, updated_at } }` · `404` if it no longer exists · `422` bad status |
| `DELETE /api/admin/contacts/:id` | none | `200 { id }` · `404` |
| `GET /api/admin/contacts/export` | same `status` and `search` filters | `text/csv` file of **all** matching rows (up to 50,000), UTF-8 with BOM so Excel opens it correctly |

"Today", "last 7 days" and "last 30 days" are unique visitors counted from local midnight in `ANALYTICS_TIME_ZONE`, rolling and including today.

## Testing

### Automated

```bash
npm test             # Vitest: validation, sanitisation, spam checks, rate limiting, analytics parsing, CSV and email escaping
npm run check        # typecheck + lint + tests + production build
```

### Manual checklist (with `.env.local` filled in and `npm run dev`)

1. **Analytics:** open `http://localhost:3000` in a private window. One row appears in `visitor_logs`. Reloading within 30 minutes adds nothing; `/admin` visits are never logged.
2. **Contact form, happy path:** submit name and email only. You see "Message sent", the row has `email_status = sent` and the email arrives with Reply-To set to the visitor.
3. **Validation:** try `asha@` as the email, `12` as the phone, or a 5-character message. Each shows an inline error, and the first invalid field gets focus.
4. **Duplicate:** submit the exact same details twice within 10 minutes. You see success both times but only one row is saved.
5. **Rate limit:** submit 6 different messages within an hour. The 6th gets "Too many requests".
6. **Email failure:** temporarily set a wrong `RESEND_API_KEY`. The enquiry is still saved and the dashboard shows "Email notification failed".
7. **Admin protection:** while signed out, `/admin` and `/admin/enquiries` redirect to `/admin/login`, and `curl http://localhost:3000/api/admin/contacts` returns `401`.
8. **Non-admin account:** a Supabase user who is not in `admin_users` cannot sign in.
9. **Dashboard:** switch between 7/30/90 days and the chart/table views; search, filter, change a status, delete (two-step confirm), export CSV, paginate (needs 21+ rows).

Example API calls:

```bash
curl -i -X POST http://localhost:3000/api/contact \
  -H "Content-Type: application/json" -H "Origin: http://localhost:3000" \
  -d '{"name":"Test User","email":"test@example.com","message":"Testing the contact API","website":"","elapsedMs":5000}'

curl -i -X POST http://localhost:3000/api/analytics \
  -H "Content-Type: application/json" -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36" \
  -d '{"visitorId":"3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a4b","path":"/"}'
```

## Code map

```text
src/
  proxy.ts                        Guards /admin pages, refreshes the admin session cookie
  app/
    (site)/                       Public portfolio (layout adds site chrome + analytics tracker)
    admin/                        Login page and dashboard (own layout, no portfolio navigation)
    api/analytics, api/contact    Public endpoints
    api/admin/**                  Session, analytics, contacts, CSV export
  components/
    analytics/AnalyticsTracker    Sends page views
    sections/ContactForm          Contact form UI
    admin/                        Dashboard UI (shell, charts, tables, dialog)
    ui/FormField, ui/Button       Shared form primitives
  hooks/                          useContactForm, useAdminResource, useDebouncedValue
  services/                       Browser-side API clients (analytics, contact, admin)
  lib/contact/validation.ts       Validation shared by the form and the API
  lib/server/                     Server-only: env, Supabase clients, guards, rate limit, email, CSV
supabase/
  migrations/                     Schema, RLS, grants, functions
  scripts/                        add/remove admin, purge old analytics
```
