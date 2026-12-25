# Contributing

Check the target branch before starting. The original sprint used develop for integration. For a change based on main, use the example below and open the pull request against main. Include the affected workflow, checks run and any limits on the evidence.

Huzaifa owns migrations in supabase/migrations/. Agree on embedding dimensions with Mudassir before writing SQL. Include workspace isolation evidence for changes to data access. Never commit local credentials or customer files.

Use the branch listed in [Role guides](ROLE-GUIDES.md). The example uses Mudassir’s branch. Substitute your own branch in the switch command.

```sh
git clone https://github.com/mudassirmunir-dev/Support-Pilot.git
cd Support-Pilot
git switch feature/ai-mudassir
git fetch origin
git merge origin/main
```

For a backend change, follow the [PowerShell checks](docs/setup.md#repeatable-checks). Run the local Supabase test explicitly because its filename falls outside normal pytest discovery. Record the tested revision and any failed checks in [isolation.md](docs/isolation.md). Stage migration files individually to exclude local Studio snippets.

Start with the first unfinished ID in [Issues](ISSUES.md). Stage only the files you changed. Keep the [Day 4 baseline](docs/day4-initial.jsonl) and [Day 5 run](docs/day5-release.jsonl) unchanged. Record future runs under new filenames and identify the tested commit. Example after verification:

```sh
git add docs/evaluation.md docs/day5-release.jsonl
git diff --cached
git commit -m "AI-05 Record release verification"
git push -u origin HEAD
```

## Frontend review

Before publishing a frontend change, follow [the frontend checks](docs/setup.md#frontend). Record the tested revision and identify simulated responses. The Day 4 test rewrites seven PNG files, so inspect the screenshot diff before staging. Use [the demo script](docs/demo.md) to check that control names and links still match the screens.

## Integration

Link the issue and ask a teammate to review the diff against the chosen base. For public chat changes, run the [reviewer and evaluation checks](docs/setup.md) and document any changes to provider inputs or automatic ticket behavior.

Keep **main** for reviewed releases. Never force-push a shared branch. Keep credentials, real customer data, uploads and model files out of commits.

## Before pushing demo evidence

Review `git status --short`, `git diff --cached` and `git ls-files`. Check reports, PDFs and screenshots for private data as well as source files. Keep local credentials, SQL editor snippets and runtime fixtures out of the commit. Record which services were live and what was restarted, as in the [Day 5 backend verification](docs/isolation.md#day-5-backend-verification).
