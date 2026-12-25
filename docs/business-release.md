# Support-Pilot backend release

## Current deployment prerequisites

Use [setup](setup.md) through migration 020, including the guest inbox and policy reviewer. Check [Railway settings](railway-deployment.md) and [official slug ownership](website-backend.md) before testing.

## Historical backend sprint

Scope covers #41, #45, #48 and the backend checks in #50. Production approval is pending. The local fixture uses fictional stores, real PDF indexing, excerpt retrieval with external generation disabled, local Supabase and Mailpit. The UI suites stub the API. Payment SDK calls are mocked.

For the current website sprint, see [official workspace setup, API map and evidence](website-backend.md).

## Local setup

1. Install backend/requirements.txt in the project virtual environment. Start local Supabase and run `supabase migration up --local` through 020. For an existing stack, restart the project with its volumes retained to pick up the changed email confirmation flag and port 5173 redirects. Avoid resetting populated databases.
2. Populate the root .env and frontend/.env from the examples. Keep the service key, mail key, Stripe credentials and LINK_SECRET on the server. Use a separate random LINK_SECRET per environment, generated with `python -c "import secrets;print(secrets.token_urlsafe(48))"`. Keep it stable across workers. Rotation invalidates signed tracking links.
3. For local mail, use MAIL_MODE=mailpit. Run `python -m uvicorn backend.app.main:app` at the root and `npm run dev` in frontend. Open http://localhost:5173. Run `python -m backend.app.mail` every minute for application messages and cleanup. View local mail at http://127.0.0.1:54324. Supabase handles its own confirmation and recovery mail. MAIL_MODE=off disables delivery and guest escalation. Do not run local mail tests with another worker consuming the queue.
4. Owner signup sends business_name as Supabase metadata. Verified email provisions the business and owner. Customer signup leaves that field empty. Configure the public assistant after uploading a PDF. Select specific versions, a unique slug and the exact frontend origin. Republishing invalidates guest sessions. Policy deletion or replacement drops that version from selection, so explicitly publish the new version.
5. Use FastAPI /docs for request schemas. Documented paths are relative to the API. The Compose reverse proxy uses /api as its prefix.

## Contracts for integration

- Sign in through Supabase. Send the access token as Bearer for member APIs. GET /workspaces returns id, name and role. See [customer support](customer-support.md) for invite, accept, removal and ticket operations. PATCH /workspaces/{id}/members/{user} accepts a role of owner or customer. Only the creator can change roles. Owner access confers full business privileges. The creator cannot be removed.
- PUT /workspaces/{id}/assistant accepts e.g. `{"slug":"north","published":true,"documents":["<indexed-uuid>"],"origins":["http://localhost:5173"],"greeting":"Ask about shipping","hours":"Weekdays","theme":"#125f50","escalation":true}`. GET reads settings. Set published to false to withdraw the portal. Optional logo must use HTTPS. GUEST_ORIGINS is a comma-separated server allowlist in addition to FRONTEND_ORIGIN. Use exact origins without trailing slashes.
- GET /help/{slug} is the web page. POST to the API at /help/{slug}/sessions with {} returns a 30-minute token and public settings. Send `{"token":"…","question":"When will my order ship?"}` to /help/{slug}/chat. The server resolves the store and selected document IDs. The response contains message_id, mode, text and page/excerpt citations. Ten session starts per IP and store, twelve questions per session and five escalations per IP and store are allowed per minute.
- POST /help/{slug}/tickets with token, message_id and email, or /contact under the same prefix with token, question and email. The reference alone cannot read a ticket. A private #track fragment from the recipient's mail is exchanged through POST /track with a token. The link expires 48 hours after queuing. Keep raw links out of telemetry. Member notifications require authenticated access. Jobs retry up to seven attempts with backoff. Resend uses a stable job idempotency key. Mailpit is a test inbox and cannot guarantee exactly-once delivery across process crashes.
- GET /workspaces/{id}/tickets supports limit, offset and status Open or Resolved. GET its /{ticket} child for history through escalation. POST /{ticket}/events with action, text and a UUID request_id. Reuse the ID for retries. Assignment uses action assigned and an owner UUID in assignee. The existing PATCH resolves. A transcript includes prior messages from the same customer in that store or the same guest session.
- Workspace owners can GET dashboard, analytics, customers, conversations and subscription under the workspace prefix. Lists support offset in batches of 100. Resolution rate is resolved tickets divided by all tickets, null for an empty queue. Plan defaults are 5 documents and 100 accepted question attempts per UTC calendar month for free, 100 and 5,000 for pro. Provider failure after reservation consumes an attempt. Use the same request_id UUID for chat retries. Duplicates return 409 without a second charge. See [AI operations](release-checks.md) for the monthly report. Confirm production limits before launch.
- Set PLATFORM_ADMINS to server-approved Supabase user UUIDs separated by commas. GET /admin/businesses, /admin/users, /admin/subscriptions, /admin/health, /admin/audit and /admin/usage. POST /admin/businesses/{id}/pause or /resume to control guest access, model requests and new documents. Pausing preserves existing member records. The service role is privileged and must never reach the browser.
- Common errors are 401 for invalid sign-in, 403 for unavailable or revoked resources, 409 for conflicts, 422 for malformed data, 429 for rate and plan limits and 503 for unavailable dependencies. For example a denied operation returns `{"detail":"Workspace operation denied"}`.

## Staging and rollback

Use an isolated Supabase project and separate DNS name. Register the exact HTTPS frontend root for confirmation and recovery. Require email confirmation. Configure authenticated Supabase SMTP and a verified Resend domain for application mail. Apply migrations after a backup. Set SITE_HOST to the hostname, FRONTEND_ORIGIN to its HTTPS origin, and the Supabase URL to a reachable hosted endpoint. On a host with ports 80 and 443 available run `docker compose up -d --build`. Caddy handles certificates and SPA fallback. The API is internal. Configure trusted proxy addresses for client IP throttling before load testing. Use the delivery profile only after configuring the sender, MAIL_MODE=resend, RESEND_KEY and a stable LINK_SECRET. Default checkout and mail delivery are disabled.

Stripe sandbox uses STRIPE_TEST_KEY, STRIPE_WEBHOOK_SECRET and STRIPE_PRICE_ID for a recurring test price. Subscribe /api/billing/webhook to customer.subscription.created, updated and deleted events. Owner POST /workspaces/{id}/billing/checkout returns a test URL. POST /billing/cancel under that workspace requests cancellation at period end. Only verified, test-mode provider state can grant the paid plan. Confirm checkout, failed renewal, cancellation, delayed replay and access expiry in a test account. Live keys are rejected.

Monitor /api/health, /api/health/supabase and authenticated /api/admin/health. Alert on 5xx spikes, failed mail, queue growth, provider outages and quota anomalies. Keep daily encrypted database backups with restricted access and rehearse restores in a different project. Record the API and web image digests before each rollout. On failure pause writes and delivery, roll back both images together, verify login and workspace isolation, and preserve new records. For an incompatible schema restore to a separate project, reconcile post-backup writes and validate policies before switching connections. The local restore drill uses synthetic auth tables and does not validate hosted auth or external services.

## Repeatable checks

Run from the repository root with only local services and fictional data.

```sh
python -m pytest tests -q
python -m pytest tests/backend/local_auth_mail.py tests/backend/local_isolation.py tests/backend/local_release.py -q
python tests/backend/restore_drill.py
docker compose config --quiet
cd frontend
npm ci
npm run build
node --test tests/ui02.test.js
npm run test:ui03
npm run test:ui04
npm run test:access
```

The release workflow also runs the two SQL regression scripts. Use UI_SCREENSHOTS to direct browser artifacts to a scratch directory. The restore drill creates two disposable databases inside the local project container, loads all migrations and restores a generated business and owner. It removes only the databases it created.

Do not launch until the integrated develop commit has passed the separate-origin widget, provider, staging HTTPS, hosted restore, external mail and payment checks. No public staging or production deployment is claimed here.
