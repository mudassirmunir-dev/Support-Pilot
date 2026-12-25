# Task checklist

Use [GitHub issues](https://github.com/mudassirmunir-dev/Support-Pilot/issues) for current assignments and status. The checklist below records sprint work. For public chat changes check [review behavior](docs/ai-flow.md), [guest isolation](docs/isolation.md) and [deployment](docs/railway-deployment.md).

Tick after review and merge. IDs refer to repository tasks. See [daily checks](MILESTONES.md).

## Day 1

- [x] **AI-01 · Mudassir Munir** — Created North and South policies, verified 384-dimensional MiniLM embeddings and tested Gemini and Groq live.
- [x] **BE-01 · Muhammad Huzaifa** — Verified Supabase sessions, created workspaces with owner memberships and tested five fictional accounts across two stores. [Commit a852849](https://github.com/mudassirmunir-dev/Support-Pilot/commit/a852849966dbd7e6d8e3278e583387029ca0cd8e)
- [x] **UI-01 · Syed Zohaib Shah** — Build React landing, signup, login and dashboard screens. Connect real authentication and workspace creation.

## Day 2

- [x] **AI-02 · Mudassir Munir** — Indexed page-level passages with 200-token windows and 30-token overlap. Both stores returned their own evidence in four local searches.
- [x] **BE-02 · Muhammad Huzaifa** — Restricted PDF uploads to owners and connected page-level indexing to workspace-filtered pgvector search. [Commit ad06312](https://github.com/mudassirmunir-dev/Support-Pilot/commit/ad063123b95d5281d08d17c957b1a7aef9dfda33)
- [x] **UI-02 · Syed Zohaib Shah** — Connect dashboard, upload and document list. Show upload errors. Render mock chat replies with citations. UI-03 replaced the demo replies with workspace API calls.

## Day 3

- [x] **AI-03 · Mudassir Munir** — Connected both providers to workspace search, verified cited sentences and tested escalation and quota fallback.
- [x] **BE-03 · Muhammad Huzaifa** — Saved private conversations and citations. Customers can open one ticket per message and owners can reply within their workspace. [Commit 4ee2373](https://github.com/mudassirmunir-dev/Support-Pilot/commit/4ee237307d6753a89af0a53ab654a9cf4252d8e2)
- [x] **UI-03 · Syed Zohaib Shah** — Connect chat history, ticket confirmation, customer tracking and owner queue. Clear old data on logout. Merged in [PR #22](https://github.com/mudassirmunir-dev/Support-Pilot/pull/22). See the [browser checks](docs/isolation.md#browser-session-checks).

## Day 4

- [x] **AI-04 · Mudassir Munir** — Ran the approved replacement set. All six answers cited the correct page and all four unsupported cases escalated. Median latency was 833 ms. [Performance report](docs/day4-performance.pdf)
- [x] **BE-04 · Muhammad Huzaifa** — Verified API and database permissions, recorded the results and documented the tested setup. [Commit e37622a](https://github.com/mudassirmunir-dev/Support-Pilot/commit/e37622a4c6c77c4576112798dffddc3e2d737994)
- [x] **UI-04 · Syed Zohaib Shah** — Check mobile layout, errors, account changes and refresh. Capture fictional screenshots and refine the demo script. Chrome checks passed at four widths with simulated authentication and API responses. See the [demo script](docs/demo.md) and [seven screenshots](docs/screenshots/ui04/). Merged at `596403f`. BE-05 covers local browser integration. The group rehearsal is tracked under UI-05.

## Day 5

- [x] **AI-05 · Mudassir Munir** — Verified `0610ed5` against all ten cases. All passed. Merged the [AI release evidence](docs/evaluation.md#ai-05-release-verification) in [PR #24](https://github.com/mudassirmunir-dev/Support-Pilot/pull/24).
- [x] **BE-05 · Muhammad Huzaifa** — Rebuilt from `c423d64`, verified saved records after restarting FastAPI and checked tracked files for private data. See the [Day 5 backend verification](docs/isolation.md#day-5-backend-verification).
- [ ] **UI-05 · Syed Zohaib Shah** — [Day 5 rehearsal and submission checklist](docs/ui05.md)
  - [x] Rehearse the owner and customer journeys in Chrome with fictional accounts and simulated API responses.
  - [x] Verify all 11 backup screenshots in the [offline viewer](docs/SupportPilot-UI05.html) and check nine public GitHub links.
  - [ ] Rehearse with the team using live services and record the attendees, revision and result.

## Post-course AI work

- [ ] [AI-06 · #31](https://github.com/mudassirmunir-dev/Support-Pilot/issues/31) · Independent evaluation and provisioned customer checks complete. Invitation acceptance awaits #29 and #30.
- [x] [AI-07 · #34](https://github.com/mudassirmunir-dev/Support-Pilot/issues/34) · Versioned indexing, scoped replacement and deletion, provider approval and content-free metrics implemented for local staging.
- [ ] [AI-08 · #37](https://github.com/mudassirmunir-dev/Support-Pilot/issues/37) · CI and local staging checks implemented. See [release evidence and outstanding gates](docs/release-checks.md).

## Follow-up frontend work

- [x] **UI-06 · #27** — The [redesign](docs/ui-review/README.md) merged in [PR #28](https://github.com/mudassirmunir-dev/Support-Pilot/pull/28).
- [ ] **UI-07 · #30** — Customer access and invitation controls implemented against a proposed contract. GitHub closed #29, but the merged API at `15fe8ed` lacks invitation and member routes. Live verification remains open.
- [ ] **UI-08 · #33** — Recovery, search, filtering and support controls implemented. Policy replacement and deletion now use PR #39. Archiving and persistent ticket events are missing from the merged API despite #32 being closed. Live verification remains open.
- [ ] **UI-09 · #36** — [Onboarding, test evidence and staging handoff](docs/customer-support.md) prepared. Staging and team rehearsal deferred.

## Frontend sprint follow-up

[PR #51](https://github.com/mudassirmunir-dev/Support-Pilot/pull/51) includes the backend from #52. The branch has invitation and ticket event routes. The earlier UI-07 and UI-08 notes describe the previous develop snapshot.

- #43 — Owner setup, assistant publication and store contact routing. Legal review, pricing and the external widget loader remain pending.
- #44 — Guest help, citations, escalation and private ticket tracking. Separate-origin embedding still requires #46.
- #47 — Owner inbox, reports, saved branding and introduction style. Migration 016 adds monthly question counts for platform administrators. Provider telemetry and sandbox payment verification remain open.
- #50 — See the [walkthrough, browser tests and release dependencies](docs/frontend-sprint.md). Staging and team rehearsal remain deferred.

## Integrated AI sprint · Mudassir

Implemented on feature/ai-mudassir, pending review and merge. See [local release evidence and limitations](docs/release-checks.md).

- [ ] #42 — Guest and member policy answers, scoped follow-ups, handoff and live evaluation.
- [ ] #46 — Widget loader, origin checks, browser integration, local mail and release decision.
- [ ] #49 — Atomic plan reservations, retry protection, token counts and owner AI usage reports.

## SupportPilot visitor release · Mudassir

Branch implementation and local evidence are in the [release report](docs/pilot/README.md). Review and merge remain separate.

- [ ] #59 — Owner signup, three versioned PDFs, verified publication and replacement.
- [ ] #60 — Pilot citations, scoped follow-ups, handoff and 20 live evaluation cases.
- [ ] #61 — Combined local release tests, two browser journeys and documented production blockers.

## Website sprint · Syed Zohaib Shah

[Frontend walkthrough and test map](docs/website-frontend.md) · integrated with the official inbox protections and Pilot source drafts.

- #54 — Animated homepage, floating previews, shared styles and motion controls. Desktop and mobile recordings use simulated responses.
- #55 — Public routes, one Ask Pilot session, official contact path and draft downloads. Final document approval is pending.
- #56 — Role-specific navigation, plan limits, reports, upload status and expanded sign-up through publication checks.
- #62 — Integrated staging and real delivery sign-off remain with the release team. Keep open until verified.

## Website sprint · Muhammad Huzaifa

[Backend verification and remaining approvals](docs/website-backend.md) · [Integrated website PR #63](https://github.com/mudassirmunir-dev/Support-Pilot/pull/63)

- [ ] #57 — Two temporary businesses passed the local inbox, tracking and isolation checks. Confirm the permanent binding and external delivery on staging.
- [ ] #58 — Public quotas matched the pricing PDF and enforcement. Verify approved terms, hosted restore, HTTPS and sandbox billing before release.
- [ ] #62 — Backend handoff tested locally. Final release requires the integrated team check.
