# Five-day SaaS planner

Sync develop each morning. Agree on payloads before coding, integrate by mid-afternoon and reserve the last hour for the daily check. The original question file was empty. Mudassir approved a [replacement set](ai/evaluation/questions.csv) before testing. Use the [hardware fallback](docs/setup.md) early. Cut visual polish before access controls.

## Day 1

**Prove the stack**

- [x] **AI-01 · Mudassir Munir** — Created North and South policies, verified 384-dimensional MiniLM embeddings and tested Gemini and Groq live.
- **BE-01 · Muhammad Huzaifa** — Start local Supabase and FastAPI. Validate sessions, create owner workspaces and seed two businesses with customer memberships.
- **UI-01 · Syed Zohaib Shah** — Build React landing, signup, login and dashboard screens. Connect real authentication and workspace creation.

**Check** — Create a workspace, sign in and deny a second account access. Confirm model and database feasibility.

## Day 2

**Upload and retrieve**

- [x] **AI-02 · Mudassir Munir** — Indexed page-level passages with 200-token windows and 30-token overlap. Both stores returned their own evidence in four local searches.
- **BE-02 · Muhammad Huzaifa** — Implement owner uploads, chunk storage, row policies and scoped vector search. Connect ingestion and reject unreadable files.
- **UI-02 · Syed Zohaib Shah** — Connect dashboard, upload and document list. Show upload errors. Render mock chat replies with citations.

**Check** — Upload one policy per business and confirm the same query returns the correct policy for each store.

## Day 3

**Complete both journeys**

- [x] **AI-03 · Mudassir Munir** — Connected both providers to workspace search, verified cited sentences and tested escalation and quota fallback.
- **BE-03 · Muhammad Huzaifa** — Connect chat, private history, ticket creation and owner replies. Persist status and verify ownership per request.
- **UI-03 · Syed Zohaib Shah** — Connect chat history, ticket confirmation, customer tracking and owner queue. Clear old data on logout.

**Check** — Answer a question, escalate another and resolve a ticket. Reload and check persistence. Freeze features.

## Day 4

**Test and repair**

- [x] **AI-04 · Mudassir Munir** — Ran the approved replacement set. All six answers cited the correct page and all four unsupported cases escalated. Median latency was 833 ms. [Performance report](docs/day4-performance.pdf)
- **BE-04 · Muhammad Huzaifa** — Run API and database isolation tests. Fix permission failures and record tested setup commands.
- **UI-04 · Syed Zohaib Shah** — Check mobile layout, errors, account changes and refresh. Capture fictional screenshots and refine the demo script.

**Check** — Review actual scores and access tests. Rehearse from a clean checkout and record limitations.

## Day 5

**Release and present**

- [x] **AI-05 · Mudassir Munir** — Verified `0610ed5` against all ten cases. All passed. Prepared the [AI release evidence](docs/evaluation.md#ai-05-release-verification) for review into `develop`.
- **BE-05 · Muhammad Huzaifa** — Rebuild on the demo laptop. Check persistence and inspect tracked files for private data.
- **UI-05 · Syed Zohaib Shah** — Rehearse both journeys with the team, prepare backup screenshots and verify submission links.

**Check** — Submit the tested revision, setup guide, evaluation and demo. Disclose incomplete features.
