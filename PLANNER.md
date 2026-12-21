# Five-day project planner

Start each day by syncing develop and naming blockers. Work in parallel, integrate by mid-afternoon and use the final hour for the daily check. If a check fails, fix it before adding optional features.

On Day 1 Huzaifa and Zohaib also reserve six answerable and four unsupported questions with expected evidence for Day 4. Keep them separate from tuning examples.

## Day 1

**Agree on the demo**

- **AI-01 · Mudassir Munir** — Prepare two short fictional PDFs. Extract page text with PyMuPDF and try local sentence embeddings. Show one matching passage.
- **BE-01 · Muhammad Huzaifa** — Start FastAPI and SQLite. Return both sample chat responses from a stub and share the API URL with Zohaib.
- **UI-01 · Syed Zohaib Shah** — Start React with Vite. Build a question form and render both sample responses using mock data.

**Daily check** — Run the UI against the API stub. Freeze the response fields and choose the retrieval method.

## Day 2

**Connect real search**

- **AI-02 · Mudassir Munir** — Index the sample pages in memory. Return the best excerpt, file and page. Set a minimum score using separate practice questions.
- **BE-02 · Muhammad Huzaifa** — Wire POST /chat to the Python function. Save each message and return its ID. Add a ticket table linked to messages.
- **UI-02 · Syed Zohaib Shah** — Replace mock chat with the real endpoint. Show loading, failure, citation and missing-evidence states.

**Daily check** — Ask one paraphrased question and one unrelated question through the browser. Check the page number manually.

## Day 3

**Complete ticket handling**

- **AI-03 · Mudassir Munir** — Handle unclear matches and conflicting passages. Run both flows with the team. Try Ollama only if the baseline passes and time remains.
- **BE-03 · Muhammad Huzaifa** — Implement ticket creation, listing and staff replies. Persist Open and Resolved states. Reject invalid message IDs.
- **UI-03 · Syed Zohaib Shah** — Add a ticket button, a customer status view and a staff view with reply and resolve controls. Prevent double clicks.

**Daily check** — Create a ticket from an unanswered question, resolve it and confirm the reply survives a restart. Freeze features.

## Day 4

**Test and repair**

- **AI-04 · Mudassir Munir** — Run the ten reserved questions. Record citations, response times, failures and retrieval mode in docs/evaluation.md. Retest fixes separately.
- **BE-04 · Muhammad Huzaifa** — Test invalid input, ticket persistence and the startup procedure. Pin working dependencies and write docs/setup.md.
- **UI-04 · Syed Zohaib Shah** — Test both flows on the demo laptop. Fix confusing states, capture screenshots and draft docs/demo.md.

**Daily check** — Review the scores, repair blocking defects and rehearse from a clean checkout.

## Day 5

**Submit**

- **AI-05 · Mudassir Munir** — Verify final results and limitations. Coordinate review of develop into main and record the tested commit.
- **BE-05 · Muhammad Huzaifa** — Verify setup and sample data on the presentation laptop. Check that no private data or secrets are tracked.
- **UI-05 · Syed Zohaib Shah** — Rehearse the demo with both teammates. Prepare screenshots as backup and check the final submission package.

**Daily check** — Submit the verified repository link, setup instructions, evaluation and demo materials. Keep time for submission problems.
