# SupportPilot interface walkthrough

Use the [current demo](../demo.md) for signed-out chat. When refreshing screenshots, capture the owner’s Documents and Assistant setup pages separately and use fictional data for the guest citation and ticket reference.

## Archived interface captures

Chrome captured these examples with simulated authentication and API responses. Workspace names, documents, messages and tickets in the application come from the authenticated API. The public homepage shows a labeled example. Live Supabase and FastAPI were not configured for this review.

| Screen | Desktop (1280 px) | Mobile (390 px) |
|---|---|---|
| Home and example citation | [Desktop](home.png) | [Mobile](home-mobile.png) |
| Owner documents and support queue | [Desktop](queue.png) | [Mobile](queue-mobile.png) |
| Customer history and expanded citation | [Desktop](customer.png) | [Mobile](customer-mobile.png) |

## Owner walkthrough

Registered a fictional owner, created North Store and uploaded the sample PDF. The document list showed the indexed status. After the customer confirmed a ticket, the owner saw the submitted question in the queue without the customer's chat history. Entered a reply and activated **Reply and resolve** using the keyboard.

![Owner queue before resolving the request](queue.png)

## Customer walkthrough

Opened North Store, asked about returns and expanded the page 1 citation. Reloaded and reopened the workspace to check history. Asked about a gift exception, confirmed the ticket and checked the matching owner reply under **My tickets**. After switching to South Store, the answer changed from 14 to 30 days and the North ticket was absent.

![Customer view after resolution](resolved.png)

## Verification

From `frontend/`, run `npm run build`, `node --test tests/ui02.test.js`, `npm run test:ui03` and `npm run test:ui04`. Set `UI_SCREENSHOTS` to a scratch folder to preserve the original Day 4 captures.

- Production build, four unit tests and both browser suites passed. Nine screens fit at 320, 390, 768 and 1280 CSS pixels.
- Used Tab to reach the file input, source summaries, ticket navigation, confirmation and resolution controls. Checked visible focus and used Enter to activate links, summaries and buttons.
- Compared sampled computed foreground and background colors on home, registration, login, owner and customer screens. The minimum measured text ratio was 6.66 to 1. This check does not certify full WCAG conformance.
