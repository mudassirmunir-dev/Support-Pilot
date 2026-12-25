# Railway deployment

[Website](https://supportpilot.up.railway.app) · [Official help](https://supportpilot.up.railway.app/help/supportpilot) · [Health endpoint](https://supportpilot.up.railway.app/api/health/supabase)

Compare the Railway deployment revision with the intended Git commit. A healthy database check alone does not verify publication, origin settings or generation. Run the two [public demo questions](demo.md) signed out and use a fictional staging workspace for ticket tests.

The root Dockerfile builds the website and API together. The final stage uses
ONNX MiniLM inference on CPU. Local Compose continues to use the original API
stage. The Railway health check is `/api/health/supabase`.

## Before deploying

1. Sign in locally with `npx.cmd @railway/cli login` and
   `npx.cmd supabase login`.
2. Select the hosted Supabase project and apply the repository's migrations to
   that project. Keep the local development database separate.
3. Set the service variables in Railway using the hosted project values.
   The build requires `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`.
   The API also uses `SUPABASE_SERVICE_ROLE_KEY`, `FRONTEND_ORIGIN`,
   `LINK_SECRET`, `SUPPORTPILOT_OWNER_ID`, `SUPPORTPILOT_WORKSPACE_ID`, and
   `PLATFORM_ADMINS` where applicable. Configure the selected AI provider and
   mail delivery settings for the features you intend to enable.
4. Set `FRONTEND_ORIGIN` to the service's public HTTPS origin. Include any
   customer embedding origins in `GUEST_ORIGINS` when needed.
5. Deploy the repository root to the intended service and generate a public
   domain if one has not been assigned. Verify the homepage, sign-in,
   document upload, customer chat, and ticket flow using fictional records.

Do not commit local `.env` files or paste credentials into chat. Review the
Railway usage dashboard before deploying and while running the service.
Free credits are limited and do not guarantee indefinite hosting.

## Public chat

Apply migrations through 021 before using the public policy reviewer and website readiness check. Set `AI_PROVIDER=gemini`, `GEMINI_API_KEY`, `GEMINI_MODEL` and
`AI_APPROVED_MODEL=gemini/<exact model name>`. For a backup, set
`AI_BACKUP_MODEL=groq/<model>` matching `GROQ_MODEL` and configure
GROQ_API_KEY to enable a second review of missing answers and provider failures.
Both providers may receive the question and up to 16 published chunks. A 17th
chunk indicates incomplete coverage and prevents automatic missing-answer tickets.
Only a verified source quote is displayed as an answer. A missing decision
requires complete coverage and enabled workspace escalation to create a ticket.
Ambiguity and technical failures do not create automatic tickets.
