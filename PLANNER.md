# Five-day SaaS planner

Sync develop each morning. Agree on payloads before coding, integrate by mid-afternoon and reserve the last hour for the daily check. Day 1 also includes a shared task for Huzaifa and Zohaib to reserve the [evaluation set](docs/evaluation.md). Check the [local environment](docs/setup.md) early. Cut visual polish before access controls.

## Day 1

**Prove the stack**

- **AI-01 · Mudassir Munir** — Create North and South sample policies. Test local embeddings, Gemini free access and GroqCloud free access. Share the vector size with Huzaifa.
- **BE-01 · Muhammad Huzaifa** — Start local Supabase and FastAPI. Validate sessions, create owner workspaces and seed two businesses with customer memberships.
- [x] **UI-01 · Syed Zohaib Shah** — Build React landing, signup, login and dashboard screens. Connect real authentication and workspace creation. The [dashboard](frontend/src/pages/Dashboard.jsx) lists memberships after sign-in.

**Check** — Create a workspace, sign in and deny a second account access. Confirm model and database feasibility.

## Day 2

**Upload and retrieve**

- **AI-02 · Mudassir Munir** — Extract PDF pages, chunk and embed them. Check both businesses get only their own passages.
- **BE-02 · Muhammad Huzaifa** — Implement owner uploads, chunk storage, row policies and scoped vector search. Connect ingestion and reject unreadable files.
- [x] **UI-02 · Syed Zohaib Shah** — Connect dashboard, upload and document list. Show upload errors. Render mock chat replies with citations. The [upload form](frontend/src/components/UploadForm.jsx) validates a single PDF up to 5 MB.

**Check** — Upload one policy per business and confirm the same query returns the correct policy for each store. Both return windows appear on page 1.

## Day 3

**Complete both journeys**

- **AI-03 · Mudassir Munir** — Connect Gemini and Groq adapters. Test both free tiers and simulate quota errors. Handle conflicts, missing evidence and API failures. Lead integration.
- **BE-03 · Muhammad Huzaifa** — Connect chat, private history, ticket creation and owner replies. Persist status and verify ownership per request.
- [x] **UI-03 · Syed Zohaib Shah** — Connect chat history, ticket confirmation, customer tracking and owner queue. Clear old data on logout. The [customer and owner test](frontend/tests/ui03.mjs) covers retry, resolution and reload.

**Check** — Answer a question, escalate another and resolve a ticket. Reload and check persistence. Freeze features.

## Day 4

**Test and repair**

- **AI-04 · Mudassir Munir** — Run the ten approved replacement questions. Record timings, modes and failures. Fix retrieval issues and retain initial scores.
- **BE-04 · Muhammad Huzaifa** — Run API and database isolation tests. Fix permission failures and record tested setup commands.
- [x] **UI-04 · Syed Zohaib Shah** — Check mobile layout, errors, account changes and refresh. Capture fictional screenshots and refine the demo script. The [demo script](docs/demo.md) links all seven labeled screenshots.

**Check** — Review actual scores and access tests. Rehearse from a clean checkout and record limitations.

## Day 5

**Release and present**

- **AI-05 · Mudassir Munir** — Rerun failed examples and coordinate the release PR. Record the tested commit.
- **BE-05 · Muhammad Huzaifa** — Rebuild on the demo laptop. Check persistence and inspect tracked files for private data.
- **UI-05 · Syed Zohaib Shah** — Rehearse both journeys with the team, check the seven existing backup screenshots and verify submission links.

**Check** — Submit the tested revision, setup guide, evaluation and demo. Disclose incomplete features.
