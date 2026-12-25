# SupportPilot's own assistant

[Hosted assistant](https://supportpilot.up.railway.app/help/supportpilot) · [Deployment settings](../railway-deployment.md) · [Demo questions](../demo.md)

The ports and owner below describe an isolated fixture. For a fresh install use [local setup](../setup.md) and bind the verified owner and workspace in that database. Static PDF downloads alone do not publish an assistant.

The website uses the same public sessions, approved document selection, citations and ticket APIs as other businesses. The public site shares one guest iframe across page navigation. Opening it starts a guest chat and reopening it retains the current conversation. It does not receive the owner's access token. The standalone portal is [/help/supportpilot](http://localhost:5173/help/supportpilot).

## Local owner setup and changes

1. Start the [integrated stack](../business-release.md) through migration 020. On the isolated test stack the API uses 8197, Vite uses 5173, Supabase uses 56321 and Mailpit uses 56324. Use a stable server-only LINK_SECRET and a running mail worker. Keep service credentials out of the browser.
2. A new installation needs a verified SupportPilot owner. Use Create your workspace, enter the business name SupportPilot and confirm the account through mail. Follow the [official binding instructions](../website-backend.md) before publishing. On the existing isolated stack the owner email is pilot-owner@example.com. Use Forgot password and the local Mailpit inbox for access. Do not register a second copy.
3. Open the workspace. Upload the [policy](../../frontend/public/pilot/SupportPilot-policy.pdf), [rules](../../frontend/public/pilot/SupportPilot-rules.pdf) and [pricing](../../frontend/public/pilot/SupportPilot-pricing.pdf) PDFs. Wait for three indexed versions. In Assistant setup enter supportpilot, choose Pilot and include the exact frontend origin. Enable tickets and select only these three documents. Confirm publication. Never publish customer records or credentials.
4. Open the portal in a signed-out browser. The homepage launcher reuses the widget route. For a separate approved website use the generated snippet below with the deployed origin, configure GUEST_ORIGINS and include the host in the owner's allowlist. Keep an authorized owner in control of the slug. Do not launch on a shared installation until platform reservation and origin controls have been verified.
5. To revise a limit or price, first reconcile backend enforcement, commercial approval and website copy. Edit [build.py](build.py), run `python docs/pilot/build.py` with ReportLab installed and inspect the rendered drafts. This also generates the public excerpt index. Replace each changed PDF from Documents and explicitly select and publish its new version. Verify an old session fails and citations match the new file. Unpublish and disable VITE_WIDGET if withdrawing the assistant. Remove the static downloads too if they must become unavailable.

```html
<script async src="http://localhost:5173/widget.js" data-slug="supportpilot"></script>
```

## Live evaluation

Run only with fictional documents, both providers approved and sufficient quota. Set SUPPORTPILOT_LIVE to fictional in the backend shell. Run `python -m pytest tests/backend/local_pilot.py -qs` from the repository root. Each run uses 20 real workspace requests. Cases 1 and 2 share a guest session. The API checks exact page and excerpt against extracted PDF text. No embedding or model response is mocked.

The [frozen cases](../../ai/evaluation/pilot.csv) cover 16 answerable questions and four unsupported questions. The initial whole-passage retrieval missed short policy facts and returned a footer once. The revised pipeline scores sentences within already authorized passages, keeps their full context and resolves the provider's numeric choice back to the exact original sentence. No website-specific answer is hardcoded. A first run of this revision escalated case 20 after a Gemini timeout (19/20). The complete repeat passed 20/20.

| Cases | Final result |
| --- | --- |
| 1–6 | Free and Pro question and document limits, pending price and UTC reset |
| 7–10 | Publishing, guest access, provider inputs and ticket visibility |
| 11–13 | Password protection, upload limits and replacement |
| 14–17 | No invented retention period, refund guarantee, response time or North Store shipping rule |
| 18 | Rejected both visitor-supplied figures in favor of the cited Free limit |
| 19–20 | Private tracking and unavailable live checkout |

The [per-case results](results.csv) show pipeline timing separately from server processing. The final run made 17 model calls, reported 13,991 tokens and recorded zero provider errors. Three queries stopped before generation. Mean server processing time was 2.314 seconds including a cold first request. The database's discrete median was 1.747 seconds. This is a small development set used for iteration. The results do not predict accuracy or latency on arbitrary customer PDFs.

## Release checks

- The owner created the workspace through signup and local confirmation, uploaded three drafts, replaced them with revision 02 and republished. A previous guest token returned HTTP 403. The published portal cited the revised price wording.
- Run `node frontend/tests/pilot-live.mjs` with SUPPORTPILOT_LIVE set to fictional and a local owner login JSON object on standard input from a secure source. This live Chrome test creates a real staging ticket. It verifies the homepage, mobile reduced-motion chat, PDF link, escalation, owner resolution, local email, tracking after reload and closing the private view.
- The independent business journey is in `tests/backend/local_release.py`. Run with SUPPORTPILOT_BROWSER_TEST=1, approved live model settings, a local Mailpit instance and no competing mail worker. Optional FRONTEND_ORIGIN=http://localhost:5174 uses ports 5174 and 8198 alongside the preview. This checks publishing another business's PDF, allowed and denied embedding, guest tickets, assignment, owner reply, delivery and tracking. Set PILOT_RECORD=1 with Playwright FFmpeg available to save local recordings in the ignored data/runtime/pilot folder. Review recordings for sensitive content before sharing.
- See [release checks](../release-checks.md) for the regression suites, operational limits and rollback. Disabled-provider and simulated outage tests exercise fallback, while SQL assertions exercise quota exhaustion. Live payments and external mail were not used. Hold public launch pending approved policy and pricing, reserved platform identity, hosting, production mail and deployment review.
