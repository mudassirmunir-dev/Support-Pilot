# Role guides

| Member | Responsibility | Branch |
|---|---|---|
| Mudassir Munir | AI and integration lead | `feature/ai-mudassir` |
| Muhammad Huzaifa | Backend and database lead | `feature/backend-huzaifa` |
| Syed Zohaib Shah | Frontend and demo lead | `feature/frontend-zohaib` |

Ask Mudassir about evidence and model behaviour, Huzaifa about API fields or storage, and Zohaib about screens and user flows. Share blockers with a reproducible example. Everyone reviews another member’s work and explains their module during the demo.

## Mudassir Munir · AI and integration lead

Own the hardest technical decisions. Choose a model that fits the laptop, preserve evidence through retrieval and decide when the system must defer to staff. Coordinate release checks.

**Owns** — ai/, tests/ai/, data/samples/, docs/evaluation.md

**Branch** — `feature/ai-mudassir`

- Day 1 · [AI-01](ISSUES.md#day-1) — Prepare two short fictional PDFs. Extract page text with PyMuPDF and try local sentence embeddings. Show one matching passage.
- Day 2 · [AI-02](ISSUES.md#day-2) — Index the sample pages in memory. Return the best excerpt, file and page. Set a minimum score using separate practice questions.
- Day 3 · [AI-03](ISSUES.md#day-3) — Handle unclear matches and conflicting passages. Run both flows with the team. Try Ollama only if the baseline passes and time remains.
- Day 4 · [AI-04](ISSUES.md#day-4) — Run the ten reserved questions. Record citations, response times, failures and retrieval mode in docs/evaluation.md. Retest fixes separately.
- Day 5 · [AI-05](ISSUES.md#day-5) — Verify final results and limitations. Coordinate review of develop into main and record the tested commit.

## Muhammad Huzaifa · Backend and database lead

Connect the interface to the AI pipeline. Own API compatibility, ticket persistence and local setup. Use fictional data only.

**Owns** — backend/, tests/backend/, .env.example, docs/setup.md

**Branch** — `feature/backend-huzaifa`

- Day 1 · [BE-01](ISSUES.md#day-1) — Start FastAPI and SQLite. Return both sample chat responses from a stub and share the API URL with Zohaib.
- Day 2 · [BE-02](ISSUES.md#day-2) — Wire POST /chat to the Python function. Save each message and return its ID. Add a ticket table linked to messages.
- Day 3 · [BE-03](ISSUES.md#day-3) — Implement ticket creation, listing and staff replies. Persist Open and Resolved states. Reject invalid message IDs.
- Day 4 · [BE-04](ISSUES.md#day-4) — Test invalid input, ticket persistence and the startup procedure. Pin working dependencies and write docs/setup.md.
- Day 5 · [BE-05](ISSUES.md#day-5) — Verify setup and sample data on the presentation laptop. Check that no private data or secrets are tracked.

On Day 1, jointly prepare the reserved questions with Syed Zohaib Shah.

## Syed Zohaib Shah · Frontend and demo lead

Make the customer journey easy to follow. Start with sample responses, then demonstrate the same flow with real data. Report confusing states with screenshots.

**Owns** — frontend/, docs/demo.md

**Branch** — `feature/frontend-zohaib`

- Day 1 · [UI-01](ISSUES.md#day-1) — Start React with Vite. Build a question form and render both sample responses using mock data.
- Day 2 · [UI-02](ISSUES.md#day-2) — Replace mock chat with the real endpoint. Show loading, failure, citation and missing-evidence states.
- Day 3 · [UI-03](ISSUES.md#day-3) — Add a ticket button, a customer status view and a staff view with reply and resolve controls. Prevent double clicks.
- Day 4 · [UI-04](ISSUES.md#day-4) — Test both flows on the demo laptop. Fix confusing states, capture screenshots and draft docs/demo.md.
- Day 5 · [UI-05](ISSUES.md#day-5) — Rehearse the demo with both teammates. Prepare screenshots as backup and check the final submission package.

On Day 1, jointly prepare the reserved questions with Muhammad Huzaifa.
