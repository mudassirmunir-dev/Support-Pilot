# Frontend sprint walkthrough

Tracks #43, #44, #47 and the frontend portion of #50. **Hold public release.** The screenshots use fictional people and intercepted API responses in local Chrome. No staging, payment, email or provider result is implied.

## Review in under two minutes

1. [Desktop home](screenshots/sprint/home.jpg) shows the question, cited passage and handoff. Try Tab and Enter on the navigation and citation. Reduced motion skips the sequence. Follow Create your workspace, verify the account and open the business.
2. As owner, upload a readable PDF. Check its indexed status, open Assistant setup and preview the greeting and logo. Draft changes disappear on leaving. Publication requires an enabled API, explicit policy selection and confirmation.
3. [Mobile help](screenshots/sprint/portal.jpg) shows a guest opening a page citation in the proposed public API fixture. The widget uses the same conversation panel. Escape returns focus to its toggle. Reload starts a new anonymous session.
4. For private support, sign in as a customer with membership. Ask about an exception, choose Open a ticket and confirm. Reload My tickets and find the reference. Guest messages do not transfer to private chat.
5. [Owner inbox](screenshots/sprint/owner.jpg) shows the result after finding the ticket, replying and resolving it. Ticket analytics divides resolved tickets by all tickets matching search and opening date, before status filtering. This measures tickets returned by the API, not AI performance. Sign back in as the customer and refresh to read the reply.

## Reproduction

From frontend with Node 22 and Chrome, run npm ci, npm run build, node --test tests/ui02.test.js, npm run test:ui03, npm run test:ui04, npm run test:access and npm run test:portal. Set UI_SCREENSHOTS to an empty output folder and UI_JPEG=1 for review images. UI-04 exercises 320, 390, 768 and 1280 CSS pixels. Portal tests use a 320 px emulated viewport. A physical mobile keyboard, live providers and production redirects still need verification.

## Integration proposals, disabled by default

The deployed host must rewrite /help/*, /widget/*, /privacy and /terms to index.html. Confirm these proposed payloads with the API and widget owners before enabling anything.

- **#41 and #42** — VITE_PUBLIC_HELP enables POST /workspaces/{id}/publish with explicit document_ids, slug, assistant, greeting, personality, domain, hours, escalation, color and optional logo data URL. Expect published true and the same slug. Require ownership and revalidate every selected version server-side. Settings reload and unpublishing still need a contract.
- POST /public/{slug}/sessions with channel help or widget returns slug, session, name, assistant, greeting and optional suggestions, hours, color and logo. POST /public/{slug}/chat with session and question returns message_id, text and public sources containing file, page and excerpt. The server must scope the session, enforce quotas and remove private content. Never expose private documents or personal information to guest sessions.
- **#45 and #46** — Guest escalation, verified tracking links, contact delivery and emails await integration. Member tickets still use the existing authenticated API. VITE_WIDGET enables the proposed widget.js data-slug snippet after publish. Keep it off until the loader, parent origin restrictions, resize and close behavior are verified on allowed and denied hosts.
- **#48 and #49** — VITE_REPORTS enables read-only GET /workspaces/{id}/reports/{view} and /admin/{view}. Expected arrays use lowercase field names from frontend/src/pages/Reports.jsx. The platform UI requires platform_admin true in app_metadata. Enforce authorization on every server request. Role changes, plan limits, billing operations, integrations and usage totals require server verification.
- Privacy and terms are drafts. GitHub issues are for public project questions only. Approved copy, pricing, private contact delivery, real two-store isolation, rollout checks and the team rehearsal remain open.
