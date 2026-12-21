# Role guides

| Member | Responsibility | Branch |
|---|---|---|
| Mudassir Munir | AI and integration lead | `feature/ai-mudassir` |
| Muhammad Huzaifa | Backend and database lead | `feature/backend-huzaifa` |
| Syed Zohaib Shah | Frontend and demo lead | `feature/frontend-zohaib` |

Ask Mudassir about evidence and model behaviour, Huzaifa about API fields or permissions, and Zohaib about screens and user flows. Share blockers with a reproducible example. Everyone reviews another member’s work and explains their module during the demo.

## Mudassir Munir · AI and integration lead

Own the hardest technical decisions. Choose a model that fits the laptop, preserve evidence through retrieval and decide when the system must defer to staff. Coordinate release checks.

**Owns** — ai/, tests/ai/, data/samples/, docs/evaluation.md

**Branch** — `feature/ai-mudassir`

- Week 1 · [AI-01](ISSUES.md#week-1) — Compare a small local model with excerpt search on one sample policy. Record RAM and response time.
- Week 2 · [AI-02](ISSUES.md#week-2) — Create three fictional policies and separate tuning examples. Extract each PDF page with its file name and page number.
- Week 3 · [AI-03](ISSUES.md#week-3) — Split pages into chunks, embed locally and index in ChromaDB. Reimporting a file must avoid duplicate results.
- Week 4 · [AI-04](ISSUES.md#week-4) — Return the top three passages with page references. Check paraphrased questions against known pages.
- Week 5 · [AI-05](ISSUES.md#week-5) — Generate answers from retrieved text only. Tune the evidence threshold on development questions. Test conflicts and model outages.
- Week 6 · [AI-06](ISSUES.md#week-6) — Review cited answers with the team and fix wrong page references. Freeze retrieval settings before evaluation.
- Week 7 · [AI-07](ISSUES.md#week-7) — Run the held-out set and report counts, median latency and failure examples. Keep the initial results.
- Week 8 · [AI-08](ISSUES.md#week-8) — Review integration, document limitations and prepare the develop to main release pull request.

## Muhammad Huzaifa · Backend and database lead

Keep each customer’s records private and connect the interface to the AI pipeline. Own API compatibility, persistence and permissions.

**Owns** — backend/, tests/backend/, .env.example, docs/setup.md

**Branch** — `feature/backend-huzaifa`

- Week 1 · [BE-01](ISSUES.md#week-1) — Write example requests and responses for both chat outcomes. Confirm field names with both teammates.
- Week 2 · [BE-02](ISSUES.md#week-2) — Start FastAPI and SQLite. Create users, documents, messages and tickets tables. Verify data survives restart.
- Week 3 · [BE-03](ISSUES.md#week-3) — Implement registration, login and roles. Hash passwords and reject customer attempts to assign staff privileges.
- Week 4 · [BE-04](ISSUES.md#week-4) — Connect admin PDF upload and chat to the Python module. Reject unreadable PDFs and save chat history.
- Week 5 · [BE-05](ISSUES.md#week-5) — Validate AI output, handle timeouts and implement ticket creation linked to an owned message. Reject foreign message IDs.
- Week 6 · [BE-06](ISSUES.md#week-6) — Implement staff replies and Open, In progress and Resolved states. Test access with two customers.
- Week 7 · [BE-07](ISSUES.md#week-7) — Run API tests for roles, history and ticket ownership. Record setup commands and dependency versions.
- Week 8 · [BE-08](ISSUES.md#week-8) — Rebuild from a clean checkout using the setup guide. Confirm no local database or secrets are tracked.

## Syed Zohaib Shah · Frontend and demo lead

Make the customer journey easy to follow. Start with sample responses, then demonstrate the same flow with real data. Report confusing states with screenshots.

**Owns** — frontend/, docs/demo.md

**Branch** — `feature/frontend-zohaib`

- Week 1 · [UI-01](ISSUES.md#week-1) — Sketch chat, source and ticket screens. Walk through one answered and one unresolved question.
- Week 2 · [UI-02](ISSUES.md#week-2) — Initialise React and Vite, add navigation and mock replies for both outcomes. Verify a clean install.
- Week 3 · [UI-03](ISSUES.md#week-3) — Build registration and login forms plus an admin upload screen. Show invalid file and sign-in errors.
- Week 4 · [UI-04](ISSUES.md#week-4) — Replace chat and upload mocks with live calls. Display the excerpt, document and page together.
- Week 5 · [UI-05](ISSUES.md#week-5) — Show missing evidence and allow manual escalation from any message. Prevent duplicate form submissions.
- Week 6 · [UI-06](ISSUES.md#week-6) — Build customer history and staff queue. Verify a staff reply and updated status appear after reload.
- Week 7 · [UI-07](ISSUES.md#week-7) — Test mobile layout, keyboard navigation, empty states and retries. Reproduce each defect before reporting it.
- Week 8 · [UI-08](ISSUES.md#week-8) — Write the demo script and rehearse both flows with sample data. Capture screenshots for the report.
