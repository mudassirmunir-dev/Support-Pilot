# Local setup plan

This scaffold does not run yet. Huzaifa will add tested commands and pinned versions here on Day 4.

1. Check Python, Node.js, Git, Docker, Supabase CLI and internet connectivity on the demo laptop. Confirm adequate space and RAM before downloading models.
2. Copy .env.example to .env and frontend/.env.example to frontend/.env. Use the local project URL and publishable key. Keep privileged keys out of the browser and Git.
3. Initialise the local Supabase project, apply completed migrations in order and create fictional accounts. Record the embedding dimension before creating vector columns.
4. Test both business policies and time a generated answer while the database is running. Test rate limits with mocks. If generation fails, label excerpts explicitly.
5. If Docker cannot run, try another team laptop or an available no-cost Supabase project with fictional data only. Do not activate paid services. If neither works, report the blocker before claiming a working SaaS demo.

Record the tested startup order, account provisioning, dependency versions and clean checkout result before release.

## API budget and privacy

Use [Gemini](https://ai.google.dev/gemini-api/docs/pricing) on a free-tier project with no paid billing. Keep [Grok](https://docs.x.ai/developers/models) disabled unless confirmed no-cost access covers the test without paid overage. Select one provider per request. Never switch automatically to a paid service. On quota exhaustion or timeout show a cited excerpt or offer a ticket. Use fictional data only.

Set GEMINI_API_KEY and GEMINI_MODEL in the root .env. For an eligible Grok test set XAI_API_KEY, GROK_MODEL, GROK_ENABLED=true and AI_PROVIDER=grok. Keep keys on the backend and out of logs. Restore AI_PROVIDER=gemini and GROK_ENABLED=false after testing.
