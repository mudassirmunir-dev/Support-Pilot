# Website backend handoff

For a new deployment apply migrations through [021](../supabase/migrations/021_website_checks.sql), after [019](../supabase/migrations/019_guest_inbox.sql) and [020](../supabase/migrations/020_guest_policy_review.sql). The original 018 instructions below explain the reserved handle. Check [provider settings](railway-deployment.md#public-chat) separately from owner verification.

Muhammad Huzaifa · [#57](https://github.com/mudassirmunir-dev/Support-Pilot/issues/57) · [#58](https://github.com/mudassirmunir-dev/Support-Pilot/issues/58) · backend portion of [#62](https://github.com/mudassirmunir-dev/Support-Pilot/issues/62)

Built on merged #51, #52 and #53 at `b7d1c00`. See [branch changes](https://github.com/mudassirmunir-dev/Support-Pilot/compare/develop...feature/backend-huzaifa) and [local checks below](#verification). Keep both issues open until staging and approvals are recorded.

## Activate the official inbox

1. Back up the target database, verify its migration history and apply through [021](../supabase/migrations/021_website_checks.sql) before deploying the new API. Check for an existing `supportpilot` portal first. If one exists, verify its creator and publication history before binding anything. Never reassign a contested handle automatically.
2. The approved operator creates the business through normal signup and verifies the company email. Check the creator against the team's approved identity out of band. Use authenticated `GET /me` and `GET /workspaces` to obtain the user UUID and workspace UUID. Confirm the owner membership and creator in the target project. A display name, email suffix or administrator role alone does not confer the handle.
3. Set backend-only `SUPPORTPILOT_OWNER_ID` and `SUPPORTPILOT_WORKSPACE_ID` to that pair. Set `FRONTEND_ORIGIN` to the exact website origin without a trailing slash. Add other approved HTTPS embed origins to `GUEST_ORIGINS` and to the assistant's origin list. Restart all API instances. Missing bindings deny official publication and guest sessions.
4. Mudassir uploads the three approved PDFs via the owner UI, selects their indexed versions and publishes slug `supportpilot` with escalation enabled. Include the website origin. Use the generated widget snippet and `/help/supportpilot` for direct access. There is no separate platform knowledge store. Verify the pricing page against `GET /plans` before publishing and after each replacement.
5. Test sign-out, a fresh guest session, a cited pricing question and a confirmed unresolved ticket. The owner checks the same workspace inbox, replies, then resolves. Test the emailed tracking link as the visitor. For account-specific help use verified signup, an invitation for the confirmed address, then member chat. A guest-supplied email is not proof of account ownership.

**Recovery.** Unpublish through the owner settings. During a lockout, an approved administrator can pause the business and the deployment operator can remove the binding and restart the API. Recover the original verified account through Supabase recovery, revoke prior sessions, inspect memberships and audit records, and recheck both UUIDs. If the creator is lost, keep publication disabled until an approved database owner can verify and audit a transfer. Changing an environment variable alone cannot transfer ownership. Check old sessions fail after republishing. Rotate compromised link secrets across the API and worker together, which invalidates outstanding signed links.

## Frontend and API map

Use the paths below relative to the API root (`/api` behind Caddy). `W` means `/workspaces/{id}`, `H` means `/help/supportpilot` or the other business's own slug. Member calls require the Supabase bearer token. Keep guest and tracking tokens out of query strings and logs.

| Page or action | Calls | Access and behavior |
|---|---|---|
| Signup, sign-in, confirmation, reset, logout | Supabase Auth, then GET /me and GET /workspaces, POST /workspaces | Confirmed business signup provisions an owner. Customer signup omits business_name. |
| Pricing and policy review | GET /plans | Public. Compare the same quotas with the reviewed PDF and assistant citations. |
| Documents | GET and POST W/documents, PUT and DELETE W/documents/{id} | Owner. Upload or replace multipart file, then explicitly select the new version. |
| Assistant and widget | GET and PUT W/assistant, POST H/sessions with optional parent_origin | Owner configures. Guest receives public settings, official flag, escalation availability and a 30-minute token. |
| Anonymous question | POST H/chat with token, question, request_id | No login. Only selected public versions are searched. Display mode, text and sources. A duplicate UUID returns 409 without another charge. |
| Contact or ticket | POST H/contact with token, email, question, request_id or H/tickets with token, email, message_id | Reuse the UUID only for identical contact retries in the same session. Replays return the same reference. Changed content returns 409. A message can open one ticket. Mail disabled returns 503. |
| Private tracking | POST /track with token from the email fragment | A reference cannot grant access. Tracking expires after 48 hours. |
| Team and invitations | GET W/members, POST W/invitations, POST W/invitations/{id}/resend or revoke, POST /invitations/preview or accept, PATCH W/members/{id}, POST W/members/{id}/remove | Owner manages invitations. Creator controls roles. Only the verified recipient accepts. |
| Customer history and questions | GET and POST W/chat | Customer's own records. Reuse request_id on retry. |
| Inbox and ticket detail | GET and POST W/tickets, GET and PATCH W/tickets/{id}, POST W/tickets/{id}/events | Customers open their own tickets and follow up. Owners assign, reply and resolve. Both can reopen. Reuse event UUIDs. |
| Owner reporting | GET W/dashboard, analytics, ai-usage, customers, conversations, subscription | Owner only. Dashboard and analytics include plan and limits. |
| Checkout and cancellation | POST W/billing/checkout or cancel, POST /billing/webhook | Owner actions use sandbox only. Signed webhook fetches current provider state. |
| Platform operations | GET /admin/users, businesses, subscriptions, usage, audit, health. POST /admin/businesses/{id}/pause or resume | Server allowlisted admin UUIDs only. Public liveness is GET /health and /health/supabase. |

Use zero-based offset. Documents and chat accept limit 1–1000, tickets 1–100, and members 1–100 with the complete roster by default. Owner and administrator report lists use 100 rows. Stop on a short page. For 401 sign in again, for 403 stop showing stale records, for 409 refresh, for 422 correct the input and for 429 wait or check the monthly quota. Show a service error on 502 or 503. Never silently reroute requests to another business.

## Release gates

`GET /plans` returns Free with 5 documents and 100 monthly requests, Pro with 100 and 5,000. Limits come from the same database function as enforcement. A document is an active version. Accepted requests count by UTC calendar month, including provider failures. Billing is disabled or sandbox. Commercial terms are null until the owner approves price, currency, refunds and cancellation. Do not advertise live checkout.

Run `python -m backend.app.preflight` in each hosted environment. This reads settings without sending mail or making payments. A pass covers configuration only. Follow [staging and rollback](business-release.md#staging-and-rollback) for HTTPS, redirects, SMTP, secret isolation, monitoring and backup drills. For rollback, pause traffic and mail, retain the database and official reservation, and keep the official portal unpublished until compatible API and web versions pass both tenant checks.

## Verification

Local Windows checks on 25 December 2026 used disposable accounts, local Supabase, Mailpit and cached embeddings. The official binding was temporary. The fixture used fictional store PDFs, not the final website knowledge base.

- All 90 regular Python tests and three local integration tests passed. Both SQL suites rolled back cleanly, the synthetic restore passed and Docker Compose validated. Hosted preflight correctly blocked the local configuration for origins, Supabase URL, owner binding, administrator IDs and mail.
- The production frontend build, four upload tests and the portal, access, UI-03 and UI-04 browser suites passed. These suites simulated API responses. The separate local browser journey ran with FastAPI and Supabase, confirmed a ticket, resolved it as the owner and reopened the private tracking view after reload.
- [Local journey](../tests/backend/local_release.py) exercises the protected handle, denied takeover, selected documents, cross-business denial, concurrent retries, owner reply, unpublish and tracking. [Account checks](../tests/backend/local_auth_mail.py) cover confirmation and recovery.
- [SQL checks](../supabase/tests/operations.sql) exercise document and question boundaries for both plans, guest throttling and expiry, expired links, webhook replay, cancellation and paid-period expiry. The [restore drill](../tests/backend/restore_drill.py) uses disposable databases and a synthetic auth schema.
- Reproduce with the [release commands](business-release.md#repeatable-checks). Set `SUPPORTPILOT_BROWSER_TEST=1` for the local release test and leave `SUPPORTPILOT_LIVE` unset. Run only in a disposable local project where the official slug is unused, port 5173 is free and no other worker consumes Mailpit jobs. Also run `npm run test:portal` from frontend. Both SQL scripts must finish with ROLLBACK.
- **External checks still open.** No approved hosted binding, official PDFs, public HTTPS deployment, external email receipt, verified sandbox checkout, hosted restore or team sign-off was established here. Stripe SDK tests use mocks. The final #62 run must use the real documents and a second independent business.

### Live provider retest on 25 December 2026

The [two-store test](../tests/backend/local_ai_live.py) ran against local FastAPI and Supabase with cached MiniLM embeddings, Gemini `gemini-3.1-flash-lite` and Groq `openai/gpt-oss-20b`. Each provider separately passed the fictional access probe. The ten [policy cases](../ai/evaluation/questions.csv) produced six generated answers with exact page citations, zero fallback excerpts and four correct escalations. Usage reports recorded seven provider calls, zero provider errors and zero pending requests. These figures exclude the two access probes.

For this test only, set `SUPPORTPILOT_LIVE=fictional` and run `python -m pytest tests/backend/local_ai_live.py -qs`. The test selects the configured model for each case without editing the normal chat approval in the ignored root `.env`. Clear the opt-in after testing. Keep keys out of the frontend and Git.

### Local official inbox and second store check

On 25 December 2026, the [two-business test](../tests/backend/local_website.py) used the three [draft PDFs from 5929354](https://github.com/mudassirmunir-dev/Support-Pilot/tree/5929354/frontend/public/pilot), temporary verified accounts, local Supabase, live generation and Mailpit. Only the documents came from the AI branch.

- The official portal cited 100 monthly Free questions on page 1. The separate store cited five business days on page 2. All four document and question limits in the pricing draft agreed with the database catalog.
- In both businesses an account-specific question escalated, the visitor confirmed a ticket and a repeat returned the same reference. The other owner was denied. Each owner resolved their ticket. Only the visitor received a tracking link, which returned the correct reply. Both portals rejected new sessions after unpublishing.
- The publication check rejected a changed PDF and an unpublished portal. Use `python -m backend.app.check_website <folder>` with the three reviewed SupportPilot PDFs to verify the exact published versions, verified creator, website origin, ticket setting and quota wording. This read-only command requires backend credentials and both official IDs. It cannot grant commercial approval or verify external delivery.

To repeat in an isolated local project with the official slug unused, set `PILOT_PDF_DIR` to the folder containing the three PDFs and `SUPPORTPILOT_LIVE=fictional` for the test process. Use Mailpit with an empty queue and no competing worker. Run `python -m pytest tests/backend/local_website.py -q` with an approved model. The temporary binding ends with the test. The permanent owner, actual website, hosted mail, payment sandbox and team approval remain release dependencies.

The same two-business test passed again after [PR #63](https://github.com/mudassirmunir-dev/Support-Pilot/pull/63) landed at `d59427e`. The integrated checkout contains the identical draft files in `frontend/public/pilot`, so the default folder now works. The frontend production build and separate simulated website checks passed at 320, 390, 768 and 1440 pixels with reduced motion. These are local browser results.


The website checker is integrated as migration 021. Its earlier branch-local 019 number collided with the guest inbox migration. Verify any shared database's existing migration history before applying changes; do not rewrite applied migration records. Default CI stubs the public review provider boundary using only fictional fixture quotes; it separately checks provider unavailability. The live model run remains opt-in.
