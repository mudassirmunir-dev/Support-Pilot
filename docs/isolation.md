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
