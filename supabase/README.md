# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

[Supabase](https://supabase.com) is an open source Postgres development platform.

## Workspace search

The AI encoder produces 384-dimensional vectors. [Migration 009](migrations/009_index_and_search_contract.sql) checks membership and restricts search to indexed documents in the requested workspace before ranking. The [database isolation checks](../docs/isolation.md) and [Day 4 AI evaluation](../docs/evaluation.md) exercise different paths. The AI evaluation used local search.

## Release verification

The [Day 5 AI run](../docs/evaluation.md#ai-05-release-verification) used an in-memory index. For database verification use the [local setup commands](../docs/setup.md) and [isolation checklist](../docs/isolation.md).
