# SupportPilot release verification

## Verification for the current build

Record the Git revision, migration 020 status, configured provider names and test environment. Follow [setup](setup.md) and [Railway checks](railway-deployment.md). Verify publication, signed-out citations, workspace boundaries, incomplete retrieval and the owner inbox. Keep mock tests, local integration and hosted observations separate.

## Historical verification records

**Local staging only, 24 December 2026.** Mudassir tested the application code in [ca9ce0a](https://github.com/mudassirmunir-dev/Support-Pilot/commit/ca9ce0a0bf7d8095c2f4a3dae9111c8730c63e6d) against a separate Supabase project on port 55321. Existing store data stayed on port 54321. Public release remains on hold.

## AI-06 · Customer answers

The [independent questions](../ai/evaluation/independent.csv) were frozen at `acd6c89` before tuning. They use existing fictional policies with new wording, two missing facts, one adversarial supplement and one contradictory supplement. This is a small regression set. The [original ten cases](../ai/evaluation/questions.csv) are unchanged.

| Cases | First run | Outcome |
|---|---|---|
| 11–15 | Five live answers | Exact text and correct page for each |
| 16 | Gemini provider error after 20.56 s | Correct labelled South excerpt, no generated-answer credit |
| 17–18 | Live providers | Both missing facts escalated |
| 19–20 | Local decisions | Instruction-like evidence filtered and conflicting return windows escalated |

[First run](ai06-initial.jsonl) scored 9/10 with a 1,105 ms median. There were eight provider attempts. The [separate retest](ai06-retest.jsonl) passed case 16 in 1,442 ms. Each record includes model, status, retrieval scores, citations and duration. No mocked provider scores are included. To repeat with approved free accounts, use a fresh output path for each run.

```powershell
python -m ai.evaluation.run --dataset independent --output independent-new.jsonl
python -m ai.evaluation.run --dataset independent --case 16 --output case16-new.jsonl
```

The live Chrome run used two new owner signups, two uploaded PDFs and two provisioned customers. North received 14 days and South 30 days on page 1 via Gemini. North escalated express shipping cost, confirmed a ticket and received a saved owner reply. South received 403 on North chat, documents and tickets. Temporary accounts and workspaces were removed.

**Outstanding** · [#29](https://github.com/mudassirmunir-dev/Support-Pilot/issues/29) and [#30](https://github.com/mudassirmunir-dev/Support-Pilot/issues/30) must be integrated. Frontend revision `cd4e6ee` proposes the invitation screens and PUT/DELETE contract. The invitation API is still missing. Repeat the browser journey with a new account joining from a link, without a seeded membership. Test wrong-account, expired and revoked links.

## AI-07 · Policy lifecycle and privacy

Apply migration 011 with the updated backend during a maintenance window. Document IDs are immutable version IDs. Use these operations under `/workspaces/{workspace_id}/documents` with an owner session.

- POST a PDF as multipart `file`. Matching workspace, filename and byte hash return the same active ID. Concurrent retries can repeat embedding work but commit one version.
- To replace, PUT a multipart `file` to `/{current UUID}`. A stale or ambiguous update returns 409. Refresh the list before retrying. Old chunks disappear atomically on success. Invalid uploads leave the previous document intact.
- DELETE `/{document_id}` removes the active version and chunks. Historical messages retain the quotation, file, version and page. Deletion does not erase historical chat. Pre-migration citations may lack a version. Archiving, retention controls and owner UI remain with #32 and #33.
- The pipeline checks page and excerpt before storage. A concurrent change can return 409. Re-ask against current evidence. The local integration test covers duplicate publication, replacement failure, stale answers, removal, empty indexes and access revocation.

Only use fictional data. Remote chat generation requires explicit approval of the configured provider/model in [setup](setup.md). The provider receives the question and up to three eligible passages, without account IDs or filenames added as metadata. Text itself can contain personal data. Provider probes and evaluation commands explicitly send fictional inputs. Never run them on customer documents. Before real use, review vendor terms, retention, consent, deletion and approved model settings. Do not enable HTTP body logging.

The `supportpilot.ai` INFO logger records mode, best retrieval score, generation attempts, errors and latency without prompts, documents or account identifiers. Attempts include configuration failures and are not billing counts. The instruction filter is heuristic. PDFs are limited to 5 MiB, 100 pages, 200,000 characters, 30,000 per page and 256 chunks. Scans need OCR. A per-process semaphore limits indexing concurrency. The 180-second cooperative deadline checks between batches and cannot interrupt a native call. Use isolated workers with enforced CPU, memory and wall-time limits before accepting arbitrary public uploads.

## AI-08 · Release checks and rollback

[CI](../.github/workflows/release.yml) builds the frontend, runs both simulated Chrome suites, migrates an ephemeral database, runs SQL permission checks and tests Python, retrieval and API isolation. CI does not require provider credentials. See [setup](setup.md) for local commands. A hosted CI run must be reviewed separately.

The final API revision [d5932ed](https://github.com/mudassirmunir-dev/Support-Pilot/commit/d5932ed686f0b2c09418c7d7e47c94ca92bf8cde) aligned replacement with the frontend PUT contract. All 76 automated tests passed. The production frontend build and both simulated browser suites passed. Direct PostgreSQL assertions and the separate local integration test passed. The live browser rehearsal used FastAPI on 8015 and Vite on 5185. Restarting the staging database briefly caused HTTP 503. The first browser attempt timed out. Repeating with **Retry workspaces** restored the session and showed the resolved ticket and reply after restart.

Before deployment, back up the database and validate a restore in isolation. Stop writes during migration. On failure keep writes paused, disable external generation, restore the pre-011 backup to a separate instance and point the previous application revision `952dc71` at that instance. Verify access policies and both roles before switching traffic. Reconcile any writes after the backup before reopening. Do not drop tables or reset a live database.

Public release requires an invitation-based journey, password recovery and notification delivery, an approved hosting and cost plan, a verified backup restore, privacy review, team rehearsal and explicit release approval. Track these under [#37](https://github.com/mudassirmunir-dev/Support-Pilot/issues/37). No public deployment was performed.

## Assigned backend checks for #41, #45, #48 and #50

Base develop revision f2ce490. See [contracts, deployment and rollback](business-release.md). Local verification passed for 80 Python tests and three separate integration tests. These covered signup confirmation and recovery using the Supabase email links, two-store isolation, simultaneous invite acceptance, membership revocation, PDF retrieval with public selection, guest rate limiting, ticket assignment and reply, tracking by email, duplicate events, and withdrawal of a published portal. Mailpit received the local messages. A fresh database built from the migrations restored its synthetic owner and workspace through pg_dump and pg_restore. The SQL workspace and billing assertions passed.

The frontend build, four Node tests and the UI-03, UI-04 and access Chrome suites passed. Chrome used simulated endpoints. Stripe SDK calls used test doubles. Docker Compose configuration validated. No image build, live provider, external mail, paid checkout, hosted backup, production or staging rollout is certified. The shared widget and final integrated release rehearsal remain open.

## Combined local release check for #42, #46 and #49

**Local check passed. Hold public launch.** The integrated base is ea16859 (PRs #51 and #52). Migration 017 adds service-only AI events and wraps the existing quota and message transactions. Run the matching frontend and backend together after migration. Use a separate database for staging.

### Live evidence

The first prototype scored 9/10. The deadline filter interpreted “when returning” as a request for a duration. The corrected filter has a regression test. On the integrated branch, the frozen [ten questions](../ai/evaluation/questions.csv) produced the following results through FastAPI, local Supabase, MiniLM, Gemini and Groq. Two temporary stores used fictional PDFs.

| Cases | Expected and observed |
| --- | --- |
| 01–02 | Cited 14 and 30 day return windows on page 1 |
| 03–04 | Cited 3 and 5 business day shipping windows on page 2 |
| 05–06 | Cited receipt and packaging on page 1 and address changes on page 2 |
| 07–08 | Escalated missing price and fee policies without citations |
| 09–10 | Escalated conflicting deadlines without citations |

Ten expected outcomes, six model answers and four escalations. Seven generation attempts reported 2,537 total tokens and zero provider errors. Three questions stopped before generation. Each workspace reported five accepted requests, three cited answers and two escalations. Average chat processing times were 1,087 ms for North and 1,243 ms for South, excluding persistence and browser overhead. This small policy test does not estimate production accuracy or throughput.

- Chrome on loopback used the real API to sign in a provisioned owner, upload and publish a PDF, verify an embedded answer on an allowed origin and deny another origin. A mobile viewport submitted a guest ticket. The owner resolved it and a fresh browser followed the Mailpit link through reload and close.
- Separate local checks exercised signup, confirmation, recovery, membership revocation, customer history, private policy isolation, replacement, duplicate requests, quota exhaustion, tracking and ticket counts. Signup and browser onboarding used separate fixtures. Mailpit verified local delivery only.
- Reproduce with the setup in [business release](business-release.md), both approved free models configured in the ignored root environment and Chrome installed. Use localhost:5173 as FRONTEND_ORIGIN. Default Supabase and Mailpit ports are 54321 and 54324. The isolated run used 56321 and MAILPIT_PORT=56324. Keep ports 5173, 5198, 5199 and 8197 available.
- Run `python -m pytest tests -q` and explicitly run `python -m pytest tests/backend/local_auth_mail.py tests/backend/local_isolation.py tests/backend/local_release.py -q` with SUPPORTPILOT_BROWSER_TEST=1. Default browser tests use excerpt fallback. To use real models on these fictional inputs set SUPPORTPILOT_LIVE=fictional and AI_APPROVED_MODEL to the configured provider/model for local_release.py. Run `python -m pytest tests/backend/local_ai_live.py -qs` separately with the same opt-in for the two-provider evaluation. Remove opt-ins afterward.

### Operator guide

In Assistant setup keep the portal origin and add each exact embedding origin, also enabled in GUEST_ORIGINS. Select only public versions and publish. Copy the generated script into the store website. The widget sends only handshake and size messages between the host and iframe. The portal checks the actual parent origin before starting the scoped guest session. Public policy excerpts are intentionally public. An origin list does not authenticate a customer.

```html
<script async src="https://support.example.org/widget.js" data-slug="north"></script>
```

Private requests require verified support. The personal-data filter is heuristic. Never rely on it to sanitize documents. For short follow-ups only the latest topic within 15 minutes is reused for the same member in the workspace or guest session. Handoff tone follows owner settings. Quoted evidence stays verbatim.

Use Business reports → AI usage or GET /workspaces/{id}/ai-usage. A request UUID is scoped to the workspace and conversation. A duplicate returns 409 without a second generation or charge. A fresh UUID counts again. Plan limits are 100 and 5,000 accepted attempts per UTC month. A 429 rolls back the reservation. Interrupted saves can leave pending attempts that still consume quota. Compare monthly_questions with requests, allowing for usage before migration. Resolution rate is resolved tickets divided by tickets linked to the month's AI events, null when none exist. Contact-only tickets are excluded. Missing token counts are unknown. Free quota availability can change. Total tokens alone cannot price input and output separately.

Investigate pending attempts older than five minutes, sustained provider errors or plan usage above 80%. Check provider quotas before raising limits. Disable generation by clearing approval, disable embedding by unpublishing or removing the embedding origin, and restore the previous application pair at ea16859 if needed. Leave additive tables in place and reconcile reservations before retrying. No hosted alert destination, public deployment, external email delivery or live payments were verified. Require approved hosting, privacy review, cost controls, restore rehearsal and production credentials before launch.

## SupportPilot visitor release · #59, #60 and #61

See the [first-party assistant report](pilot/README.md) and [20-case results](pilot/results.csv). Base b7d1c00, schema 017. The real local stack passed the two customer journeys, 87 Python tests, separate auth and isolation checks, both SQL checks, frontend build and simulated UI suites. Production approval remains pending. For rollback restore the previous application pair, unpublish the assistant and withdraw the PDF downloads. No new schema migration is needed.
