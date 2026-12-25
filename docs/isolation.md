# Workspace isolation checklist

## Guest isolation checks for migration 020

Publish distinct policies under two test slugs. Start separate signed-out sessions and check each citation against the correct PDF. Confirm an unpublished PDF cannot be cited. Replace a published version and check the old session cannot read stale evidence. Verify the other owner cannot see the first store’s guest ticket. Record the tested revision and results separately from the member checks below.

## Member isolation procedure

Use fictional North and South owners plus two North customers and one South customer. Test the API and direct database policies separately.

- [x] Signed-out requests cannot read private records.
- [x] A North account cannot access South documents, searches, messages or tickets even when given a South ID.
- [x] North and South searches return only their own policy and citations.
- [x] North customers cannot read each other’s messages or tickets, upload files, grant roles or resolve tickets.
- [x] Owners can reply only within their workspace. Cross-workspace ticket references fail.
- [x] Browser tests clear previous history and citations on logout and account changes using simulated sessions.
- [x] Repeat the browser walkthrough with live Supabase accounts and FastAPI.

Record account role, operation, expected result, actual result and tested commit. Any leak blocks the multi-business release.

## Day 1 workspace and membership checks

Tested the local working tree based on `1691da8` with the uncommitted BE-01 changes and migration `005_workspace_memberships.sql`. FastAPI ran through its test client with real sessions from local Supabase. Direct REST requests used the same user tokens so PostgreSQL enforced each user's permissions.

| Account | Operation | Expected | Actual |
|---|---|---|---|
| Signed out | FastAPI `GET /me`, `GET /workspaces`, `POST /workspaces` | Reject with HTTP 401 | HTTP 401 for all three |
| Signed out | Read workspace or membership records through Supabase REST | Deny both reads | Both denied |
| Two owners and three customers | FastAPI `GET /workspaces` | Return the account's own store and role | All five matched |
| Two owners and three customers | Query the other store by its ID through Supabase REST | Return no rows | Empty result for each account |
| Two owners and three customers | Read memberships through Supabase REST | Return only the caller's membership | Exactly one correct row for each account |
| Three customers | Update own membership role to owner through Supabase REST | Deny the write and keep the customer role | HTTP 403 for all three. FastAPI still reported customer |
| Temporary owner and customer | Run `supabase/tests/workspace_isolation.sql` directly against PostgreSQL | Create owner membership, restrict reads, deny role changes and block anonymous privileges | All SQL assertions passed and test data rolled back |

Day 4 covers the backend checks below. See [browser session checks](#browser-session-checks) for frontend coverage.

## Day 2 document and search isolation

The initial BE-02 checks used migrations 006–008. The final integration in `ad06312` used migration 009 for document IDs and similarity scores. The live run used FastAPI TestClient, local Supabase Auth and PostgreSQL, two temporary workspaces, and the cached all-MiniLM-L6-v2 model. Each workspace had its own owner and customer.

The first run returned HTTP 502 for uploads and searches because the local service-role key contained a line break. After correcting the saved local configuration, one run stopped on an unexpected document list response. A fresh run with the cached model loaded before uploads passed all checks below. The backend and AI suites passed all 40 tests.

| Account | Operation | Expected | Actual |
|---|---|---|---|
| Signed out | Upload a document | Require sign-in | HTTP 401 |
| North customer and South owner | Upload to North | Deny both requests | HTTP 403 for both |
| North owner | Upload oversized, corrupt, empty and text-free files | Reject each file and save no documents | HTTP 413 for oversize, HTTP 422 for the other three, zero document rows |
| Both owners | Upload and list their own policy | Show one indexed policy per workspace | HTTP 201 on upload and HTTP 200 on listing. Each policy stored pages 1 and 2 with 384 values per embedding |
| Both customers | List documents and read raw chunks directly through Supabase | Deny access | HTTP 403 for each operation |
| North customer | Search own store for dispatch timing | North page 2 first | North page 2 ranked first, 3 business days. Both returned passages belonged to North |
| South customer | Search own store for dispatch timing | South page 2 first | South page 2 ranked first, 5 business days. Both returned passages belonged to South |
| Both customers | Search the other workspace by ID | Deny access | HTTP 403 in both directions |

The temporary workspaces were removed after testing. The 16 automated Day 2 tests use mocked service calls and embeddings to check application behavior. The live results above came from separate local integration checks. See Day 4 for chat and ticket results.


## Day 3 chat and ticket isolation verified on Day 4

| Test | Expected | Actual |
|---|---|---|
| Customer asks question | Message saved | Saved and returned in history |
| Customer retrieves history | Own messages only | Own messages only |
| Another customer reads history | Private messages hidden | Empty history |
| Customer creates ticket | Open | Open |
| Duplicate ticket request | Same ticket returned | Same ticket ID |
| Customer attempts reply | 403 | 403 |
| Owner resolves ticket | Resolved | Resolved with reply |
| Other workspace owner attempts reply | Access denied | 403 across stores, 404 for a foreign ticket ID in own store |
| Customer reloads tickets | Reply persists | Saved reply and status returned |

## Day 4 backend checks

Muhammad Huzaifa recorded the BE-04 checks in `e37622a`. A repeat run on the integrated code at `dbbd738` passed 68 backend and AI tests, the [local Supabase integration test](../tests/backend/local_isolation.py) and the [PostgreSQL assertions](../supabase/tests/workspace_isolation.sql). The integration test used the cached model and disabled generation. It removed its temporary accounts and workspaces after testing.

Tested backend revision 4ee2373 with migrations through 010 and the BE-04 local test. See [setup](setup.md) for reproduction. The API used real local Supabase sessions, PDF indexing and pgvector search. The test disabled generation to check the excerpt fallback.

| Actor and operation | Expected | Observed |
|---|---|---|
| Signed-out caller reads documents, chat or tickets | Deny | FastAPI 401 and anonymous REST reads denied |
| North owner requests South records through FastAPI | Deny | 403 for documents, chat and tickets |
| Owners request another store's document ID directly | No rows | Empty in both directions |
| Both customers ask about dispatch | Cite own page 2 | North 3 business days and South 5 business days with correct filenames |
| Customer asks in the other store | Deny | 403 in both directions |
| North peer reads private messages or tickets directly | No rows | Empty results |
| Owner reads customer messages directly | No rows | Empty results |
| Customer reads raw chunks, changes role or invokes privileged search | Deny | 403 for all three |
| South customer references a North message | Reject | 404 |

Direct PostgreSQL assertions passed and rolled back. The browser checks below exercise the visible session state separately.

Rehearsal from a clean Git export with the BE-04 requirements and test added passed 68 backend and AI tests plus one local integration test. The run reused the existing Python environment, cached weights and running Supabase database. The Day 5 rebuild is recorded below.

## Browser session checks

Syed Zohaib Shah’s UI-03 and UI-04 suites passed on a clean frontend export of `596403f`. Chrome used fictional identities and simulated HTTP responses. See [setup](setup.md#frontend) to repeat the checks.

| Action | Expected result | Observed |
|---|---|---|
| Switch from North customer to owner | Hide customer history | Owner queue visible, no chat log |
| Return to the customer after resolution | Show saved reply, discard unsent question | Reply visible, draft empty |
| Sign out, reload and open South as another customer | Clear North ticket, identity and answer | Landing page after reload, then South’s 30-day policy and an empty ticket list |
| Change to a second customer in the same store | Clear the prior conversation, citations and drafts | Empty conversation, no citation controls, tickets or draft |

For the live check, repeat these transitions with separate accounts. Stop the demo if any earlier customer’s private data remains visible.

## Day 5 coverage

Both simulated Chrome suites passed on `0610ed5`, including account changes and reloads. Docker Desktop was offline and the local database keys were unset. The later BE-05 run below used live local sessions. The [ten AI cases](evaluation.md#ai-05-release-verification) used local search.

## Day 5 backend verification

Muhammad Huzaifa · BE-05 · 23 December 2026 · `feature/backend-huzaifa` at `c423d64`

The local Windows machine served as the demo machine. A fresh clone used a new Python environment and `npm ci`. The run reused cached MiniLM weights and the local Supabase database through migration 010. PostgreSQL stayed online throughout.

| Check | Result |
|---|---|
| Python and database | `pip check` found no broken dependencies. All 68 regular tests and the separate Supabase integration test passed. SQL assertions completed with `ROLLBACK`. |
| Frontend | Production build, four upload tests and both simulated Chrome suites passed. |
| Owner uploads | Each owner uploaded the matching sample PDF and saw indexed status. |
| Customer citations | The same return question showed 14 days for North and 30 for South, both on page 1. North retained its citation after reload. |
| Ticket handoff | A North customer confirmed a gift ticket. The owner replied and resolved it. The South customer saw no North ticket. |
| FastAPI restart | In a fresh Chrome session, the original customer saw the saved reply, resolved status and citation. The owner saw the document and resolved ticket. A second North customer saw an empty conversation, no citations and no tickets. |

The browser run used five temporary accounts, two workspaces, local authentication, FastAPI and pgvector. It removed the fixtures on exit. Generation was disabled to test excerpt fallback. The [AI evaluation](evaluation.md) and [timed team rehearsal](ui05.md) are separate.

The tracked-file scan checked 136 paths, file contents and extracted PDF text against local credentials, common token patterns and private filenames. The email flag in the Supabase configuration was a commented example. A text recognition scan of all 11 screenshots found no credential warnings. No matching secrets were found. Local SQL snippets stayed outside the commit. See [how to repeat the restart check](setup.md#repeat-the-backend-restart-check).
