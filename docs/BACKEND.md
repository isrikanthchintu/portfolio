# Backend: analytics, contact form and admin dashboard

This guide covers the server side of the portfolio: how it is built, how to set up Supabase, Resend and Vercel, the API reference, and how to test it.

## Overview

| Feature | How it works |
|---|---|
| Visitor analytics | `AnalyticsTracker` (client) sends one page view per path per 30 minutes to `POST /api/analytics`. The server classifies the device from the User-Agent, keeps only the referrer's hostname, and stores the row in `visitor_logs`. No IP address, cookie or personal data is stored. |
| Behaviour events | `BehaviorTracker` starts a per-tab session (`sessionStorage`), captures first-touch attribution (`utm_source`, `utm_medium`, `utm_campaign`, `ref`, landing referrer), and sends events with `trackEvent()` to `POST /api/track` using `navigator.sendBeacon` (falling back to `fetch` with `keepalive`). The server validates the payload, adds coarse location (country, region, city), network (ASN) and a device / OS / browser summary from request headers, and stores the event in `visitor_events`. |
| Lead capture | A one-field prompt under the projects and three quick actions in the contact section send an email address or LinkedIn profile URL to `POST /api/inquiry`, along with the session's attribution and viewed projects. The lead is stored in `leads` with a snapshot of the session timeline, then an alert goes to Discord, Slack, a generic webhook and/or email. |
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
- **Privacy:** tracking is skipped for Do Not Track / Global Privacy Control, known bots and automated browsers, `/admin`, and any browser that ticks "Exclude this browser from analytics" in the admin header (set automatically when you sign in). The same rules apply to `/api/track`, to the GA4 / Clarity scripts, and to the session context attached to leads (a lead sent with DNT/GPC on is stored without session, attribution or viewed projects).
- **What is stored for events and leads:** country, region, city and network (ASN), derived from Vercel's request headers, plus a device type, OS and browser name. **Raw IP addresses are never stored**; the IP is used only in memory (or as an HMAC for rate limiting) and discarded. Referrers are reduced to their hostname. The session ID lives in `sessionStorage` and ends when the tab closes. No cookies are set for visitors.
- **Third-party analytics are opt-in:** Google Analytics 4 and Microsoft Clarity load only when `NEXT_PUBLIC_GA_ID` / `NEXT_PUBLIC_CLARITY_ID` are set. Clarity records sessions, so it stays disabled unless you set its ID deliberately.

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
| `DISCORD_WEBHOOK_URL` | For lead alerts | No | Discord channel webhook. Mentions are disabled in alerts. |
| `SLACK_WEBHOOK_URL` | For lead alerts | No | Slack incoming webhook. |
| `LEAD_WEBHOOK_URL` | For lead alerts | No | Any HTTPS endpoint that accepts a JSON `POST` (structured lead payload). |
| `EVENTS_WEBHOOK_URL` | No | No | Receives every event as JSON when Supabase is not configured (log-only mode). |
| `NEXT_PUBLIC_GA_ID` | No | Yes | GA4 measurement ID (`G-…`). Not loaded when empty. |
| `NEXT_PUBLIC_CLARITY_ID` | No | Yes | Microsoft Clarity project ID. Not loaded when empty. |

Every configured lead channel is notified, and the lead email is sent through Resend when the Resend variables are set. Webhook URLs must use `https` (`http://localhost` is allowed for local testing).

**Without Supabase**, `/api/track` and `/api/inquiry` still work: events and leads are written to the server log (`[track]` / `[inquiry]` lines), a short session timeline is kept in memory so alerts still show activity, and rate limits are kept in memory.

If the Supabase variables or `RATE_LIMIT_SECRET` are missing, the APIs answer `503` with a friendly message and the portfolio itself keeps working. If the Resend variables are missing, enquiries are still saved and marked "Email notification failed" in the dashboard.

## Supabase setup

1. Create a project at [supabase.com](https://supabase.com). Any region works; the one closest to your Vercel region is best.
2. **Run the migrations.** Open **SQL Editor → New query**, paste the whole of `supabase/migrations/20261208000000_portfolio_backend.sql`, and click **Run**. Then do the same with `supabase/migrations/20261210000000_visitor_intelligence.sql`, which adds `visitor_events`, `leads` and `submit_lead`. Both create tables, indexes, RLS policies, grants and functions, and both are safe to run again.
   - With the Supabase CLI instead: `supabase link --project-ref <ref>` then `supabase db push`.
3. **Create your admin user.** Go to **Authentication → Users → Add user → Create new user**, enter your email and a strong password, and tick **Auto Confirm User**.
4. **Grant admin access.** In the SQL Editor, open `supabase/scripts/add_admin.sql`, replace `you@example.com` with that email, and run it. The final `select` lists everyone with admin access.
   - Add more admins later by repeating steps 3–4. Remove one with `supabase/scripts/remove_admin.sql`.
5. **Recommended hardening:** in **Authentication → Sign In / Providers**, turn off **Allow new users to sign up**. Sign-ups could never reach the dashboard (they are not in `admin_users`), but there is no reason to allow them.
6. Copy the keys from **Project Settings → API** into your environment variables (`SUPABASE_URL`, the anon/publishable key, and the service_role/secret key).

### Data retention

Visitor logs and events are kept indefinitely. To delete events older than 12 months, run `supabase/scripts/purge_visitor_events.sql`. To delete old page-view analytics, edit the interval in `supabase/scripts/purge_visitor_logs.sql` (default 12 months) and run it in the SQL Editor. To preview first, run `select count(*) from public.visitor_logs where visited_at < now() - interval '12 months';`.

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

#### `POST /api/track`

Records a behaviour event. Always `204 No Content` unless the payload is invalid or the client is rate-limited. Bots, DNT and GPC requests get `204` and nothing is stored.

```json
{
  "name": "case_study_expand",
  "sessionId": "3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a4b",
  "visitorId": "8e0b6f7a-1c2d-4e3f-9a8b-7c6d5e4f3a2b",
  "path": "/",
  "referrer": "https://www.linkedin.com/",
  "attribution": { "utmSource": "linkedin", "utmMedium": "social", "utmCampaign": "launch", "ref": "post", "landingReferrer": "https://www.linkedin.com/", "landingPath": "/" },
  "screen": "1920x1080",
  "language": "en-IN",
  "metadata": { "projectSlug": "kuvera-pos", "projectName": "Kuvera" }
}
```

| Field | Rules |
|---|---|
| `name` | One of `session_start`, `scroll_depth`, `project_view`, `case_study_expand`, `project_demo_click`, `project_repo_click`, `resume_download`, `contact_copy`, `outbound_social_click`, `lead_intent_select`, `lead_submit`. |
| `sessionId` | Required UUID from `sessionStorage`. `visitorId` is optional. |
| `path` | Same rules as `/api/analytics`. |
| `attribution` | Optional. Each value is trimmed to 100 characters; referrers keep only the hostname. |
| `screen` / `language` | Optional, `WIDTHxHEIGHT` and a BCP 47 tag. Malformed values are dropped. |
| `metadata` | Optional flat object, up to 12 keys, values are strings (max 200 chars), numbers or booleans. |

The server adds `country`, `region`, `city`, `asn`, `device_type`, `os` and `browser`. Storage happens after the response is sent.

Responses: `204` · `400` invalid payload · `403` cross-origin · `413`/`415` · `429` more than 120 per minute (kept in memory per server instance, so the limit is approximate on Vercel).

| Event | Fired when | Metadata |
|---|---|---|
| `session_start` | First page load in a tab | `hasUtm`, `hasRef` |
| `scroll_depth` | 25 / 50 / 75 / 100 % reached, once per page per session | `depth` |
| `project_view` | At least half of a project card has been on screen | `projectSlug`, `projectName` |
| `case_study_expand` | "What I built" opened (button or card click) | `projectSlug`, `projectName` |
| `project_demo_click` / `project_repo_click` | A project link is clicked (only once `links` are added in `src/data/portfolio.ts`) | `projectSlug`, `projectName` |
| `resume_download` | Any resume link | `location`: `hero`, `header`, `mobile_nav`, `contact` |
| `contact_copy` | Copy email button, email `mailto` link, phone link, or selecting and copying the email / LinkedIn URL | `channel`, `method` |
| `outbound_social_click` | LinkedIn / GitHub links | `platform`, `location`: `hero`, `contact`, `footer` |
| `lead_intent_select` | A quick action is chosen | `intent` |
| `lead_submit` | A lead was accepted | `intent`, `source`, `contactType` |

Static (server-rendered) links are tracked by adding `{...trackAttributes("event_name", { key: "value" })}` from `src/lib/tracking/events.ts`; a single delegated listener sends them. In client components, call `trackEvent()` from `src/services/trackingService.ts`.

#### `POST /api/inquiry`

```json
{
  "contact": "linkedin.com/in/asha-rao",
  "note": "Could you share the POS architecture notes?",
  "intent": "architecture_notes",
  "source": "contact_quick_action",
  "sessionId": "3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a4b",
  "visitorId": null,
  "viewedProjects": ["kuvera-pos"],
  "attribution": { "utmSource": "linkedin", "ref": "post" },
  "path": "/",
  "website": "",
  "elapsedMs": 5400
}
```

| Field | Rules |
|---|---|
| `contact` | Required. A valid email (lower-cased) or a LinkedIn profile URL in any common form (`linkedin.com/in/…`, `https://in.linkedin.com/in/…`), normalised to `https://www.linkedin.com/in/<handle>`. |
| `note` | Optional, up to 500 characters and 2 links. |
| `intent` | `project_followup`, `architecture_notes`, `intro_call` or `quick_connect`. |
| `source` | `projects_prompt` or `contact_quick_action`. |
| `viewedProjects` | Only known project slugs are kept, at most 10. |
| `website` / `elapsedMs` | Honeypot and fill time, as for the contact form; the minimum is 2 seconds. |

The same email/LinkedIn + intent within 10 minutes is silently de-duplicated (one row, one alert). `notification_status` on the row records `sent`, `failed` or `skipped` (no channel configured).

Responses: `201 { ok: true, message }` · `422 validation_failed` / `too_fast` · `429` (5 per hour per IP; shared via Postgres when Supabase and `RATE_LIMIT_SECRET` are set) · `403` · `413`/`415` · `500`.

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

### Visitor intelligence: local check

1. Run `npm run dev` (with Supabase configured and the `20261210` migration applied, or without Supabase for log-only mode).
2. Send an event and a lead:

```bash
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36"
GEO=(-H "x-vercel-ip-country: IN" -H "x-vercel-ip-country-region: TG" -H "x-vercel-ip-city: Hyderabad")

curl -i -X POST http://localhost:3000/api/track -A "$UA" "${GEO[@]}" \
  -H "Content-Type: application/json" -H "Origin: http://localhost:3000" \
  -d '{"name":"case_study_expand","sessionId":"3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a4b","path":"/","metadata":{"projectName":"Kuvera","projectSlug":"kuvera-pos"}}'

curl -i -X POST http://localhost:3000/api/inquiry -A "$UA" "${GEO[@]}" \
  -H "Content-Type: application/json" -H "Origin: http://localhost:3000" \
  -d '{"contact":"linkedin.com/in/test-user","intent":"intro_call","source":"contact_quick_action","sessionId":"3f2b8c1e-4a5d-4e6f-8a7b-9c0d1e2f3a4b","viewedProjects":["kuvera-pos"],"website":"","elapsedMs":5000}'
```

   Expect `204` and `201`. Locally the geo headers come only from the `-H` flags above. Check `visitor_events` / `leads` in Supabase, or the `[track]` / `[inquiry]` lines in the terminal. To see the alert without a real channel, point `LEAD_WEBHOOK_URL` at a request-bin URL.
3. In the browser (normal window, DNT/GPC off, not signed in to `/admin`), open DevTools → Network, filter `track`, then scroll, expand a project, click the resume link and copy the email. Each fires one request. Submit a lead from the projects prompt or a quick action and confirm the alert arrives.

### Visitor intelligence: production check on Vercel

1. Deploy, then visit the site from a phone on mobile data and expand a project.
2. In Supabase, run `select country, region, city, asn, device_type, os, browser from visitor_events order by occurred_at desc limit 5;`. Real values for `country`/`region`/`city` confirm Vercel's geo headers are reaching the function. Vercel does not document an ASN header, so `asn` stays empty unless Vercel sends `x-vercel-ip-as-number`.
3. To see the raw headers, open Vercel → Project → Logs and filter for `/api/track`. The request shows the `x-vercel-ip-*` headers.
4. Open `https://<your-domain>/?utm_source=linkedin&ref=test`, submit a lead, and check the alert shows `ref=test · utm_source=linkedin`.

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
    api/track, api/inquiry        Behaviour events and lead capture
    api/admin/**                  Session, analytics, contacts, CSV export
  components/
    analytics/AnalyticsTracker    Sends page views
    analytics/BehaviorTracker     Session, scroll depth and data-track click events
    analytics/ThirdPartyAnalytics Optional GA4 / Clarity scripts
    leads/                        Lead prompt, quick actions, shared lead form
    sections/ContactForm          Contact form UI
    admin/                        Dashboard UI (shell, charts, tables, dialog)
    ui/FormField, ui/Button       Shared form primitives
  hooks/                          useContactForm, useAdminResource, useDebouncedValue
  services/                       Browser-side API clients (analytics, contact, admin, tracking, leads, visitor session)
  lib/tracking/events.ts          Event names, attribution type, trackAttributes()
  lib/leads/validation.ts         Lead validation shared by the forms and the API
  lib/contact/validation.ts       Validation shared by the form and the API
  lib/server/                     Server-only: env, Supabase clients, guards, rate limit, email, CSV,
                                  tracking store adapter, request enrichment, lead alerts
supabase/
  migrations/                     Schema, RLS, grants, functions
  scripts/                        add/remove admin, purge old analytics
```
