# Five-day SaaS planner

For current work, check [issues](ISSUES.md), reproduce the affected path using [local setup](docs/setup.md), then verify both the owner and signed-out visitor journeys before a [release](docs/railway-deployment.md).

## Original sprint schedule

Sync develop each morning. Agree on payloads before coding, integrate by mid-afternoon and reserve the last hour for the daily check. The original question file was empty. Mudassir approved a [replacement set](ai/evaluation/questions.csv) before testing. Use the [local environment](docs/setup.md) early. Cut visual polish before access controls.

## Day 1

**Prove the stack**

- [x] **AI-01 · Mudassir Munir** — Created North and South policies, verified 384-dimensional MiniLM embeddings and tested Gemini and Groq live.
- [x] **BE-01 · Muhammad Huzaifa** — Verified Supabase sessions, created workspaces with owner memberships and tested five fictional accounts across two stores.
- [x] **UI-01 · Syed Zohaib Shah** — Build React landing, signup, login and dashboard screens. Connect real authentication and workspace creation. The [dashboard](frontend/src/pages/Dashboard.jsx) lists memberships after sign-in.

**Check** — Create a workspace, sign in and deny a second account access. Confirm model and database feasibility.

## Day 2

**Upload and retrieve**

- [x] **AI-02 · Mudassir Munir** — Indexed page-level passages with 200-token windows and 30-token overlap. Both stores returned their own evidence in four local searches.
- [x] **BE-02 · Muhammad Huzaifa** — Restricted PDF uploads to owners and connected page-level indexing to workspace-filtered pgvector search.
- [x] **UI-02 · Syed Zohaib Shah** — Connect dashboard, upload and document list. Show upload errors. Render mock chat replies with citations. The [upload form](frontend/src/components/UploadForm.jsx) validates a single PDF up to 5 MB.

**Check** — Upload one policy per business and confirm the same query returns the correct policy for each store. Both return windows appear on page 1.

## Day 3

**Complete both journeys**

- [x] **AI-03 · Mudassir Munir** — Connected both providers to workspace search, verified cited sentences and tested escalation and quota fallback.
- [x] **BE-03 · Muhammad Huzaifa** — Saved private conversations and citations. Customers can open one ticket per message and owners can reply within their workspace.
- [x] **UI-03 · Syed Zohaib Shah** — Connect chat history, ticket confirmation, customer tracking and owner queue. Clear old data on logout. The [customer and owner test](frontend/tests/ui03.mjs) covers retry, resolution and reload.

**Check** — Answer a question, escalate another and resolve a ticket. Reload and check persistence. Freeze features.

## Day 4

**Test and repair**

- [x] **AI-04 · Mudassir Munir** — Ran the approved replacement set. All six answers cited the correct page and all four unsupported cases escalated. Median latency was 833 ms. [Performance report](docs/day4-performance.pdf)
- [x] **BE-04 · Muhammad Huzaifa** — Verified API and database permissions, recorded the results and documented the tested setup.
- [x] **UI-04 · Syed Zohaib Shah** — Check mobile layout, errors, account changes and refresh. Capture fictional screenshots and refine the demo script. The [demo script](docs/demo.md) links all seven labeled screenshots.

**Check** — Review actual scores and access tests. Rehearse from a clean checkout and record limitations.

## Day 5

**Release and present**

- [x] **AI-05 · Mudassir Munir** — Verified `0610ed5` against all ten cases. All passed. Merged the [AI release evidence](docs/evaluation.md#ai-05-release-verification) in [PR #24](https://github.com/mudassirmunir-dev/Support-Pilot/pull/24).
- [x] **BE-05 · Muhammad Huzaifa** — Rebuilt from `c423d64`, verified saved records after restarting FastAPI and checked tracked files for private data. See the [Day 5 backend verification](docs/isolation.md#day-5-backend-verification).
- **UI-05 · Syed Zohaib Shah** — Rehearse both journeys with the team, check the seven existing backup screenshots and verify submission links.

**Check** — Submit the tested revision, setup guide, evaluation and demo. Disclose incomplete features.
