# Frontend sprint walkthrough

For the current UI, follow the [owner and guest walkthrough](customer-support.md). Check the floating launcher, signed-out chat, mobile navigation and ticket reference on a test workspace.

## Original sprint evidence

Tracks #43, #44, #47 and the frontend portion of #50. **Hold public release.** The screenshots show fictional people and intercepted API responses in local Chrome. No staging, payment, email or provider result is implied.

## Review in under two minutes

1. [Desktop home](screenshots/sprint/home.jpg) shows the question, cited passage and handoff. Try Tab and Enter on the navigation and citation. Reduced motion skips the sequence. Follow Create your workspace, verify the account and open the business.
2. As owner, upload a readable PDF. Check its indexed status, open Assistant setup and preview the greeting and logo. Choose Manage publishing to load the stored configuration. Publish selected policies requires explicit selection and confirmation. Unpublish uses the last saved settings.
3. [Mobile help](screenshots/sprint/portal.jpg) shows a guest opening a page citation in the public API fixture. The widget uses the same conversation panel. Escape returns focus to its toggle. Reload starts a new anonymous session.
4. For private support, sign in as a customer with membership. Ask about an exception, choose Open a ticket and confirm. Reload My tickets and find the reference. Guest messages do not transfer to private chat.
5. [Owner inbox](screenshots/sprint/owner.jpg) shows the result after finding the ticket, replying and resolving it. Ticket analytics divides resolved tickets by all tickets matching search and opening date, before status filtering. This measures tickets returned by the API, not AI performance. Sign back in as the customer and refresh to read the reply.

## Reproduction

From frontend with Node 22 and Chrome, run npm ci, npm run build, node --test tests/ui02.test.js, npm run test:ui03, npm run test:ui04, npm run test:access and npm run test:portal. Set UI_SCREENSHOTS to an empty output folder and UI_JPEG=1 for review images. UI-04 exercises 320, 390, 768 and 1280 CSS pixels. Portal tests use a 320 px emulated viewport. A physical mobile keyboard, live providers and production redirects still need verification.

## Backend integration

This branch incorporates Huzaifa’s commit 650f9ba from PR #52. See [business release](business-release.md) for migrations through 017, local email, origins and API configuration. Public help, member access, ticket events and reports are on by default. Each can be disabled via frontend/.env.example. Restart Vite after changing flags.

- Owners manage the public assistant through GET and PUT on /workspaces/{id}/assistant. The server stores an assistant name, introduction style, secure logo URL, theme, greeting, hours, allowed origins and escalation. Introduction style changes the greeting only. The selected personality also controls AI handoff wording.
- Guest requests use /help/{slug}/sessions, chat, tickets and contact without member credentials. Public sources contain page and excerpt only. The homepage Contact section routes to a store by its published slug. Contact and escalation require the server to enable email. The private email fragment is removed from the URL, exchanged through POST /track and kept in session storage until Close private view or sign-out.
- Use the owner inbox to inspect an open ticket transcript, assign it to yourself or a listed owner, reply, reopen or resolve. The creator controls role changes. Reports use workspace dashboard, analytics, customers, conversations and subscription resources. Signed-in administrators can use /?admin with server allowlist enforcement. Monthly usage counts accepted question attempts, deduplicated by request ID. Business reports includes AI usage and provider errors.
- Sandbox checkout is off unless VITE_SANDBOX_BILLING=true and the backend has approved test credentials. The widget UI is available at /widget/{slug}. The loader defaults on. Include both the portal and host origins before copying the script.
- The CI API job sets SUPPORTPILOT_BROWSER_TEST=1 for tests/backend/local_release.py. After its API and mail assertions it creates a disposable owner, starts loopback FastAPI and runs [Chrome against the real local API](../frontend/tests/local-portal.mjs). Chrome signs in, uploads a PDF, publishes selected policies and verifies saved branding. A separate mobile browser opens a citation and submits a ticket. The owner resolves it and a fresh browser opens the Mailpit tracking link, reloads and closes it. External generation is disabled. It requires Chrome, the frontend dependencies, local Supabase, Mailpit and free ports 5173 and 8197.
- See [combined local evidence](release-checks.md) for #42, #46 and #49. Keep release open for production email, sandbox payment verification, legal review, hosted isolation and deployment approval.
