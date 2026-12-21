# Workspace isolation checklist

Use fictional North and South owners plus two North customers and one South customer. Test the API and direct database policies separately. All checks are pending.

- [ ] Signed-out requests cannot read private records.
- [ ] A North account cannot access South documents, searches, messages or tickets even when given a South ID.
- [ ] North and South searches return only their own policy and citations.
- [ ] North customers cannot read each other’s messages or tickets, upload files, grant roles or resolve tickets.
- [ ] Owners can reply only within their workspace. Cross-workspace ticket references fail.
- [ ] Logout and account changes clear previous history and citations.

Record account role, operation, expected result, actual result and tested commit. Any leak blocks the multi-business release.
