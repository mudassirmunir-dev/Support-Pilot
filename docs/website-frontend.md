# Website sprint evidence

Current acceptance checks cover the [public help page](customer-support.md), the launcher on the [website](https://supportpilot.up.railway.app) and the separate owner pages for documents and assistant setup. Confirm the guest can ask without signing in, read a citation and keep a ticket reference when escalation occurs.

## Recorded sprint checks

Syed Zohaib Shah · #54, #55, #56 and frontend checks for #62

## Public journey

- [Desktop screenshot](website/website-1440.jpg) and [desktop recording](website/website-1440.webm)
- [Mobile screenshot](website/website-390.jpg) and [mobile recording](website/website-390.webm)

These local Chrome captures use fictional replies and simulated API calls. The sample in the homepage shows a returns policy. Ask Pilot uses the real widget loader. The test opens it from the hero, asks about Free, expands the citation, closes with Escape, visits Pricing and reopens the same chat with the floating launcher.

The [website suite](../frontend/tests/website.mjs) checks the eleven public destinations at 320, 390, 768 and 1440 pixels, navigation history, reload, 404 recovery, the mobile menu, reduced motion, primary action contrast, single-session chat, PDF links and overflow. Run npm run test:website in frontend after npm ci with Chrome installed. To capture video, install Playwright FFmpeg and set UI_SCREENSHOTS to a scratch directory and RECORD_SITE to 1.

## Routes and activation

The public routes are /, /product, /solutions, /how-it-works, /pricing, /faq, /about, /contact, /privacy, /terms and /acceptable-use. The host must serve index.html for deep links while preserving static and API paths. /help/{slug}, /widget/{slug} and /track are separate clients. They do not mount the public launcher. The admin entry is /?admin after sign-in, with server-enforced access.

The site uses /widget.js with VITE_PILOT_SLUG defaulting to supportpilot. The official portal requires the server’s official flag. The widget opens a guest session on demand and clears its iframe when leaving the public site. Use the [backend handoff](website-backend.md) for migrations through 021, approved owner and workspace binding, allowed origins, link signing and delivery worker configuration. The homepage contact page links directly to the official portal and offers a public GitHub alternative without personal information.

The [policy, rules and pricing drafts](pilot/README.md) have HTML equivalents and PDF downloads. Only exact indexed excerpts from the official assistant link to known PDF paths. Pricing reads the API catalog. If plan limits differ from the draft or cannot be verified, the pricing page withholds the pricing download. Review the HTML and PDFs together before approval. No live checkout is offered.

## Authenticated journeys and release checks

The local [confirmation test](../tests/backend/local_auth_mail.py) now checks that a freshly verified owner can upload and publish a PDF. [Browser integration](../frontend/tests/local-portal.mjs) exercises a separate disposable business, owner login, PDF upload, publishing, an allowed and denied embed, ticket resolution and private tracking after refresh. [Access checks](../frontend/tests/access.mjs) cover revoked membership and account changes. GitHub Actions runs these in separate web and API jobs. See the PR for the current run.

External provider results in the team reports apply to their recorded runs. This frontend verification does not establish hosted availability, approved policies, real email receipt, payment verification or team sign-off. Keep release #62 open for the integrated staging run.
