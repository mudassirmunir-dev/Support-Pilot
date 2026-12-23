# Task checklist

Tick after review and merge. IDs refer to repository tasks. See [daily checks](MILESTONES.md).

## Day 1

- [x] **AI-01 · Mudassir Munir** — Created North and South policies, verified 384-dimensional MiniLM embeddings and tested Gemini and Groq live.
- [x] **BE-01 · Muhammad Huzaifa** — Start local Supabase and FastAPI. Validate sessions, create owner workspaces and seed two businesses with customer memberships.
- [x] **UI-01 · Syed Zohaib Shah** — Build React landing, signup, login and dashboard screens. Connect real authentication and workspace creation.

## Day 2

- [x] **AI-02 · Mudassir Munir** — Indexed page-level passages with 200-token windows and 30-token overlap. Both stores returned their own evidence in four local searches.
- [x] **BE-02 · Muhammad Huzaifa** — Implement owner uploads, chunk storage, row policies and scoped vector search. Connect ingestion and reject unreadable files.
- [x] **UI-02 · Syed Zohaib Shah** — Connect dashboard, upload and document list. Show upload errors. Render mock chat replies with citations. UI-03 replaced the demo replies with workspace API calls.

## Day 3

- [x] **AI-03 · Mudassir Munir** — Connected both providers to workspace search, verified cited sentences and tested escalation and quota fallback.
- [x] **BE-03 · Muhammad Huzaifa** — Connect chat, private history, ticket creation and owner replies. Persist status and verify ownership per request.
- [x] **UI-03 · Syed Zohaib Shah** — Connect chat history, ticket confirmation, customer tracking and owner queue. Clear old data on logout. Merged in [PR #22](https://github.com/mudassirmunir-dev/Support-Pilot/pull/22). See the [browser checks](docs/isolation.md#browser-session-checks).

## Day 4

- [x] **AI-04 · Mudassir Munir** — Ran the approved replacement set. All six answers cited the correct page and all four unsupported cases escalated. Median latency was 833 ms. [Performance report](docs/day4-performance.pdf)
- [x] **BE-04 · Muhammad Huzaifa** — Run API and database isolation tests. Fix permission failures and record tested setup commands.
- [x] **UI-04 · Syed Zohaib Shah** — Check mobile layout, errors, account changes and refresh. Capture fictional screenshots and refine the demo script. Chrome checks passed at four widths with simulated authentication and API responses. See the [demo script](docs/demo.md) and [seven screenshots](docs/screenshots/ui04/). Merged at `596403f`. The live browser rehearsal remains open.

## Day 5

- [x] **AI-05 · Mudassir Munir** — Verified `0610ed5` against all ten cases. All passed. Merged the [AI release evidence](docs/evaluation.md#ai-05-release-verification) in [PR #24](https://github.com/mudassirmunir-dev/Support-Pilot/pull/24).
- [ ] **BE-05 · Muhammad Huzaifa** — Rebuild on the demo laptop. Check persistence and inspect tracked files for private data.
- [ ] **UI-05 · Syed Zohaib Shah** — [Day 5 rehearsal and submission checklist](docs/ui05.md)
  - [x] Rehearse the owner and customer journeys in Chrome with fictional accounts and simulated API responses.
  - [x] Verify all 11 backup screenshots in the [offline viewer](docs/SupportPilot-UI05.html) and check nine public GitHub links.
  - [ ] Rehearse with the team using live services and record the attendees, revision and result.
