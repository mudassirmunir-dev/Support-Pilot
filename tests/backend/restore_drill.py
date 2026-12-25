"""Local Docker drill using only generated databases and fictional data."""

from pathlib import Path
from subprocess import run
from uuid import uuid4


def drill():
    prefix = ["docker", "exec", "-i", "supabase_db_Support-Pilot"]

    def execute(*args, content=None):
        return run(
            [*prefix, *args], input=content, check=True, capture_output=False, stdout=-1
        ).stdout

    def sql(database, query):
        return execute(
            "psql",
            "-XqAt",
            "-U",
            "postgres",
            "-d",
            database,
            "-v",
            "ON_ERROR_STOP=1",
            content=query.encode(),
        )

    created = []
    try:
        for _ in range(2):
            name = "drill_" + uuid4().hex
            execute("createdb", "-U", "postgres", "-T", "template0", name)
            created.append(name)
        source, target = created
        sql(
            source,
            """
        create schema auth;
        create schema extensions;
        create table auth.users(id uuid primary key, email text, created_at timestamptz default now(),
          email_confirmed_at timestamptz,raw_user_meta_data jsonb);
        create function auth.uid() returns uuid language sql as $$
          select current_setting('request.jwt.claim.sub',true)::uuid $$;
        grant usage on schema auth to authenticated;
        """,
        )
        for migration in sorted(Path("supabase/migrations").glob("*.sql")):
            sql(source, migration.read_text(encoding="utf8"))
        sql(
            source,
            """insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data)
           values(gen_random_uuid(),'owner@example.com',now(),'{"business_name":"Restore fixture"}');""",
        )
        backup = execute("pg_dump", "-U", "postgres", "-Fc", source)
        execute(
            "pg_restore",
            "-U",
            "postgres",
            "--exit-on-error",
            "-d",
            target,
            content=backup,
        )
        assert (
            sql(
                target,
                "select name,role from public.workspaces join public.memberships on workspace_id=id",
            ).strip()
            == b"Restore fixture|owner"
        )
        sql(target, Path("supabase/tests/operations.sql").read_text())
        print("Restored generated business and owner. Quota and billing checks passed.")
    finally:
        for name in created:
            execute("dropdb", "-U", "postgres", name)


if __name__ == "__main__":
    drill()
