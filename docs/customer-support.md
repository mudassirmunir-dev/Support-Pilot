# Customer access and support workflows

## What works with the current services

The UI uses the existing Supabase client for registration, confirmation resend, recovery email, password changes and profile updates. The workspace URL is a navigation hint. The client first loads the signed-in user's workspace list and opens only an authorized match. Returning to the tab checks membership again. A forbidden workspace request clears that view, and HTTP 401 leads to sign-in.

Chat history searches the loaded questions, answers and source filenames. The queue filters the loaded tickets by status. Document and ticket totals come from the current API lists. Owners can replace and delete indexed policies with the API in [PR #39](https://github.com/mudassirmunir-dev/Support-Pilot/pull/39). The server requires [migration 011](../supabase/migrations/011_policy_versions.sql). Membership management, archiving and ticket conversations are still missing from the merged API.

## Owner onboarding

1. Choose **Create your workspace**, register, confirm the email if prompted and sign in. Create a business workspace and open it.
2. Upload one text-based PDF of up to 5 MB. Check indexing status and refresh the list. For a failed index, check that the PDF contains readable text.
3. Use **Replace** to select a text PDF and confirm both names. For a conflict, review the refreshed list before retrying. **Delete policy** requires confirmation. Existing chat citations remain available. Document and citation labels show the first eight characters of the immutable version ID. Older citations may have no version.
4. When membership support is enabled, open **Customers**. Invite the customer's email. Share a fresh link only with the intended recipient. Resend or revoke a pending invitation, or remove a member to end access.
5. Filter the **Support queue** by open tickets. Enter a reply and choose **Reply and resolve**. With conversation updates enabled, use **Reply without closing** to keep the ticket open.

## Customer onboarding

1. Ask the store for an invitation. Open it, sign in or register with the invited email and verify that address. If verification opens a different tab, reopen the original invitation after signing in.
2. Check the email and store name before choosing **Accept invitation**. For a mismatch choose **Switch account**. Ask the owner to replace an expired or revoked link.
3. In **Policy chat**, ask a question and expand a source to read its page and excerpt. Use **Chat history** to find earlier answers. Use **Back to workspaces** to switch stores.
4. Open and confirm a ticket under a message. Filter **My tickets** and refresh to see replies. With updates enabled, send a follow-up or reopen a resolved ticket with a new message.
5. Use **Profile** to update a display name. For a lost password choose **Forgot password?** on the sign-in form and follow the emailed link. Sign out before handing over a shared device.

## Proposed API contracts for backend coordination

Both switches default to false. The current backend does not implement these proposed extensions. Confirm payloads, CORS, authorization, delivery and persistence with the backend lead before enabling either switch. Browser controls do not grant access.

### #29 and #30 · VITE_MEMBERS

- Send links to the frontend root with fragment `#invite=<encoded-token>`. The page removes the fragment and uses tab-scoped session storage until the visitor accepts or dismisses the invitation. Keep tokens out of logs, query strings and screenshots.
- Authenticated `POST /invitations/preview` and `POST /invitations/accept` take a JSON `token`. Preview returns `workspace_name`. Acceptance returns `workspace_id`. The server must verify the account and expiry and make acceptance atomic and customer-only.
- Under `/workspaces/{id}`, `GET /members` returns an array of `id`, `email` and `status` (active or pending). POST an email to `/invitations`. POST to `/invitations/{id}/resend`, `/invitations/{id}/revoke` or `/members/{id}/remove`. Creation and resend can return a one-time `token` for copying. Return a safe error detail on failure.

### #32 and #33 · VITE_UPDATES for ticket events only

- Policy operations are independent of this switch. Under the workspace prefix, PUT a multipart `file` to `/documents/{id}` and DELETE the same path. The document ID identifies the current version. A successful DELETE with `removed: false` means the old version is already absent.
- POST `action`, `text` and `request_id` to `/tickets/{id}/events`. Actions are `reply`, `follow_up` and `reopen`. Deduplicate retries server-side. Ticket lists should include ordered `events` with id, author_role, created_at, action and text. The existing reply-and-resolve PATCH still sends only `reply`.

## Reproduce the review

From `frontend/` with Node and Chrome installed, run `npm ci`, `npm run build`, `node --test tests/ui02.test.js`, `npm run test:ui03`, `npm run test:ui04` and `npm run test:access`. Set `UI_SCREENSHOTS` to a scratch directory to leave previous evidence unchanged. Set `ACCESS_SHOTS` to a directory to regenerate the new examples.

The browser suites simulate auth and HTTP. The access suite enables the proposed integrations only inside its Vite test server. [Invitation preview](screenshots/access/invitation.png) · [Customer follow-up](screenshots/access/customer.png) · [Owner controls](screenshots/access/members.png)

## #36 · Staging handoff

No staging deployment or group rehearsal is recorded here. Use a dedicated HTTPS frontend origin with its own API and Supabase project. Configure the public values in [the frontend example](../frontend/.env.example), allow the exact frontend origin in FastAPI and register the frontend root as an allowed Supabase email redirect. Keep private keys on the server. Build with `npm run build -- --mode staging` and serve `dist/` from the origin root. Preserve query parameters on reload.

Before release, use two fresh stores and verified accounts to repeat the [team walkthrough](ui05.md), invitation and recovery links, ticket handoff, access removal and cross-account checks on mobile and desktop. Record revision, environment, attendees, defects and fictional screenshots. Do not infer live results from the simulated runs.
