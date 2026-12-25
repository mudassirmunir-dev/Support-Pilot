# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

## Frontend connection

Follow [local setup](../docs/setup.md) to apply migrations through [020](migrations/020_guest_policy_review.sql). Migration [010](migrations/010_chat_and_tickets.sql) covers member chat and tickets, [018](migrations/018_website.sql) adds website support and [019](migrations/019_guest_inbox.sql) adds the guest inbox. The browser uses the Supabase URL and publishable key for sign-in. It passes the session token to FastAPI for workspace operations. Never place the service-role key in a `VITE_` variable.

Prepare separate fictional customer memberships for North and South before the [demo](../docs/demo.md). The [session checks](../docs/isolation.md#browser-session-checks) describe what happens when users switch accounts.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Backend migrations through Day 4

- [005](migrations/005_workspace_memberships.sql) creates the workspace and its owner membership together.
- [006](migrations/006_documents_and_chunks.sql) links chunks to documents in the same workspace. Apply 007 and 008 before 009, which updates both database functions.
- [010](migrations/010_chat_and_tickets.sql) saves private history, checks message ownership on ticket creation and restricts resolution to workspace owners.

Run the [SQL assertions](tests/workspace_isolation.sql) and the [API integration check](../tests/backend/local_isolation.py) using the [PowerShell commands](../docs/setup.md#repeatable-checks). The SQL test rolls back its fixtures. The API test removes its own accounts and workspaces.

## Workspace search

The AI encoder produces 384-dimensional vectors. [Migration 009](migrations/009_index_and_search_contract.sql) checks membership and restricts search to indexed documents in the requested workspace before ranking. The [database isolation checks](../docs/isolation.md) and [Day 4 AI evaluation](../docs/evaluation.md) exercise different paths. The AI evaluation used local search.

## Release verification

The [Day 5 AI run](../docs/evaluation.md#ai-05-release-verification) used an in-memory index. For database verification use the [local setup commands](../docs/setup.md) and [isolation checklist](../docs/isolation.md).

The [BE-05 restart check](../docs/isolation.md#day-5-backend-verification) kept the local database running through a FastAPI restart. Leave the database intact between writing and reading the ticket. Keep local SQL editor snippets out of the release commit.
