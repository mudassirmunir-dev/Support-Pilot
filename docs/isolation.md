# Workspace isolation checklist

Use fictional North and South owners plus two North customers and one South customer. Test the API and direct database policies separately.

- [ ] Signed-out requests cannot read private records.
- [ ] A North account cannot access South documents, searches, messages or tickets even when given a South ID.
- [ ] North and South searches return only their own policy and citations.
- [ ] North customers cannot read each other’s messages or tickets, upload files, grant roles or resolve tickets.
- [ ] Owners can reply only within their workspace. Cross-workspace ticket references fail.
- [ ] Logout and account changes clear previous history and citations.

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

The release checklist above remains open for documents, searches, messages, tickets and frontend session changes.

## Day 2 document and search isolation

Tested the BE-02 working tree based on `9792464` with migrations 006–008. The live run used FastAPI TestClient, local Supabase Auth and PostgreSQL, two temporary workspaces, and the cached all-MiniLM-L6-v2 model. Each workspace had its own owner and customer.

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

The temporary workspaces were removed after testing. The 16 automated Day 2 tests use mocked service calls and embeddings to check application behavior. The live results above came from separate local integration checks. Chat citations, ticket permissions and frontend session changes remain pending.


## Day 3 chat and ticket isolation

| Test | Expected | Actual |
|---|---|---|
| Customer asks question | Message saved | Pending |
| Customer retrieves history | Own messages only | Pending |
| Another customer reads history | Private messages hidden | Pending |
| Customer creates ticket | Open | Pending |
| Duplicate ticket request | Same ticket returned | Pending |
| Customer attempts reply | 403 | Pending |
| Owner resolves ticket | Resolved | Pending |
| Other workspace owner attempts reply | Access denied | Pending |
| Customer reloads tickets | Reply persists | Pending |