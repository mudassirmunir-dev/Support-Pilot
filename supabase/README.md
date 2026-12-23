# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

## Frontend connection

Follow [local setup](../docs/setup.md) to apply migrations through [010](migrations/010_chat_and_tickets.sql) for chat and ticket persistence. The browser uses the Supabase URL and publishable key for sign-in. It passes the session token to FastAPI for workspace operations. Never place the service-role key in a `VITE_` variable.

Prepare separate fictional customer memberships for North and South before the [demo](../docs/demo.md). The [session checks](../docs/isolation.md#browser-session-checks) describe what happens when users switch accounts.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.
