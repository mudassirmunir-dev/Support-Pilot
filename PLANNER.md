# Project planner

Proposed eight-week plan. Each row below has a matching task in [Issues](ISSUES.md). Work in parallel using mocks until the live interface is ready. At each weekly review, demonstrate the checkpoint and record blockers before starting dependent work.

## Week 1 · Feasibility

- **Mudassir Munir** (AI-01) — Compare a small local model with excerpt search on one sample policy. Record RAM and response time.
- **Muhammad Huzaifa** (BE-01) — Write example requests and responses for both chat outcomes. Confirm field names with both teammates.
- **Syed Zohaib Shah** (UI-01) — Sketch chat, source and ticket screens. Walk through one answered and one unresolved question.

**Review** — Agree on hardware mode and payloads before integrating.

## Week 2 · Foundations

- **Mudassir Munir** (AI-02) — Create three fictional policies and separate tuning examples. Extract each PDF page with its file name and page number.
- **Muhammad Huzaifa** (BE-02) — Start FastAPI and SQLite. Create users, documents, messages and tickets tables. Verify data survives restart.
- **Syed Zohaib Shah** (UI-02) — Initialise React and Vite, add navigation and mock replies for both outcomes. Verify a clean install.

**Review** — Run the UI with mocks and the API health check locally.

## Week 3 · Ingestion and access

- **Mudassir Munir** (AI-03) — Split pages into chunks, embed locally and index in ChromaDB. Reimporting a file must avoid duplicate results.
- **Muhammad Huzaifa** (BE-03) — Implement registration, login and roles. Hash passwords and reject customer attempts to assign staff privileges.
- **Syed Zohaib Shah** (UI-03) — Build registration and login forms plus an admin upload screen. Show invalid file and sign-in errors.

**Review** — Verify a customer cannot upload and a sample PDF is searchable from Python.

## Week 4 · First live answer

- **Mudassir Munir** (AI-04) — Return the top three passages with page references. Check paraphrased questions against known pages.
- **Muhammad Huzaifa** (BE-04) — Connect admin PDF upload and chat to the Python module. Reject unreadable PDFs and save chat history.
- **Syed Zohaib Shah** (UI-04) — Replace chat and upload mocks with live calls. Display the excerpt, document and page together.

**Review** — Upload a fresh policy, ask a question and reopen its cited answer after refresh.

## Week 5 · Evidence and fallback

- **Mudassir Munir** (AI-05) — Generate answers from retrieved text only. Tune the evidence threshold on development questions. Test conflicts and model outages.
- **Muhammad Huzaifa** (BE-05) — Validate AI output, handle timeouts and implement ticket creation linked to an owned message. Reject foreign message IDs.
- **Syed Zohaib Shah** (UI-05) — Show missing evidence and allow manual escalation from any message. Prevent duplicate form submissions.

**Review** — An unanswered question produces one ticket only after customer confirmation.

## Week 6 · Resolution

- **Mudassir Munir** (AI-06) — Review cited answers with the team and fix wrong page references. Freeze retrieval settings before evaluation.
- **Muhammad Huzaifa** (BE-06) — Implement staff replies and Open, In progress and Resolved states. Test access with two customers.
- **Syed Zohaib Shah** (UI-06) — Build customer history and staff queue. Verify a staff reply and updated status appear after reload.

**Review** — Complete one ticket from creation to resolution and verify isolation.

## Week 7 · Evaluation

- **Mudassir Munir** (AI-07) — Run the held-out set and report counts, median latency and failure examples. Keep the initial results.
- **Muhammad Huzaifa** (BE-07) — Run API tests for roles, history and ticket ownership. Record setup commands and dependency versions.
- **Syed Zohaib Shah** (UI-07) — Test mobile layout, keyboard navigation, empty states and retries. Reproduce each defect before reporting it.

**Review** — Review failures together and prioritise privacy, incorrect citations and broken flows.

## Week 8 · Delivery

- **Mudassir Munir** (AI-08) — Review integration, document limitations and prepare the develop to main release pull request.
- **Muhammad Huzaifa** (BE-08) — Rebuild from a clean checkout using the setup guide. Confirm no local database or secrets are tracked.
- **Syed Zohaib Shah** (UI-08) — Write the demo script and rehearse both flows with sample data. Capture screenshots for the report.

**Review** — All three demonstrate their work and review the release before merging.
