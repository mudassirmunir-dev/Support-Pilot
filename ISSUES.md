# Issue backlog

These are repository tasks. Use the ID in your pull request. Check a task after review and merge.

## Week 1

- [ ] **AI-01** · Mudassir Munir — Compare a small local model with excerpt search on one sample policy. Record RAM and response time.
- [ ] **BE-01** · Muhammad Huzaifa — Write example requests and responses for both chat outcomes. Confirm field names with both teammates.
- [ ] **UI-01** · Syed Zohaib Shah — Sketch chat, source and ticket screens. Walk through one answered and one unresolved question.

## Week 2

- [ ] **AI-02** · Mudassir Munir — Create three fictional policies and separate tuning examples. Extract each PDF page with its file name and page number.
- [ ] **BE-02** · Muhammad Huzaifa — Start FastAPI and SQLite. Create users, documents, messages and tickets tables. Verify data survives restart.
- [ ] **UI-02** · Syed Zohaib Shah — Initialise React and Vite, add navigation and mock replies for both outcomes. Verify a clean install.

## Week 3

- [ ] **AI-03** · Mudassir Munir — Split pages into chunks, embed locally and index in ChromaDB. Reimporting a file must avoid duplicate results.
- [ ] **BE-03** · Muhammad Huzaifa — Implement registration, login and roles. Hash passwords and reject customer attempts to assign staff privileges.
- [ ] **UI-03** · Syed Zohaib Shah — Build registration and login forms plus an admin upload screen. Show invalid file and sign-in errors.

## Week 4

- [ ] **AI-04** · Mudassir Munir — Return the top three passages with page references. Check paraphrased questions against known pages.
- [ ] **BE-04** · Muhammad Huzaifa — Connect admin PDF upload and chat to the Python module. Reject unreadable PDFs and save chat history.
- [ ] **UI-04** · Syed Zohaib Shah — Replace chat and upload mocks with live calls. Display the excerpt, document and page together.

## Week 5

- [ ] **AI-05** · Mudassir Munir — Generate answers from retrieved text only. Tune the evidence threshold on development questions. Test conflicts and model outages.
- [ ] **BE-05** · Muhammad Huzaifa — Validate AI output, handle timeouts and implement ticket creation linked to an owned message. Reject foreign message IDs.
- [ ] **UI-05** · Syed Zohaib Shah — Show missing evidence and allow manual escalation from any message. Prevent duplicate form submissions.

## Week 6

- [ ] **AI-06** · Mudassir Munir — Review cited answers with the team and fix wrong page references. Freeze retrieval settings before evaluation.
- [ ] **BE-06** · Muhammad Huzaifa — Implement staff replies and Open, In progress and Resolved states. Test access with two customers.
- [ ] **UI-06** · Syed Zohaib Shah — Build customer history and staff queue. Verify a staff reply and updated status appear after reload.

## Week 7

- [ ] **AI-07** · Mudassir Munir — Run the held-out set and report counts, median latency and failure examples. Keep the initial results.
- [ ] **BE-07** · Muhammad Huzaifa — Run API tests for roles, history and ticket ownership. Record setup commands and dependency versions.
- [ ] **UI-07** · Syed Zohaib Shah — Test mobile layout, keyboard navigation, empty states and retries. Reproduce each defect before reporting it.

## Week 8

- [ ] **AI-08** · Mudassir Munir — Review integration, document limitations and prepare the develop to main release pull request.
- [ ] **BE-08** · Muhammad Huzaifa — Rebuild from a clean checkout using the setup guide. Confirm no local database or secrets are tracked.
- [ ] **UI-08** · Syed Zohaib Shah — Write the demo script and rehearse both flows with sample data. Capture screenshots for the report.
