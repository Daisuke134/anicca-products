# Enterprise quote requests

The paid simulation diagnostic compares two options. Buyers can ask to include one live message test over seven days. Only send after agreeing on the audience and measurement plan and confirming participant consent.

Both email links request the same three fields and use the same company mailbox. The diagnostic uses “Paid Simulation Diagnostic”. The diagnostic with the optional live test uses “Paid Intervention Inquiry”. These subjects match the existing company inquiry counter. Below the two links, show the mailbox and label each subject so buyers can copy them into webmail when the links do not open. Keep the existing links, inquiry fields and catalog routes unchanged.

For a paid comparison of two models against a baseline, link to the existing ManagerBench quote section at /managerbench#compare. Keep the four-week financial-crime pilot separate. An inquiry records interest only. It does not place an order or authorize a live test.

When buyers select the paid comparison in the inquiry form or open `/inquiry?offer=comparison`, show a bilingual example covering the decision, target population, current baseline and desired timing above the question box. Let it wrap on small screens and stay visible while typing. Switching away restores the original message A/B example without changing the buyer’s text or the submission fields.

## Paid services in the product catalog

The [Japanese homepage](https://aniccaai.com/ja) links to the English [catalog](https://aniccaai.com/products/). In `public/products/index.html`, separate paid services from the nine products. Link the simulation and optional consent-based test to [/enterprise#simulation-diagnostic](https://aniccaai.com/enterprise#simulation-diagnostic). Use the [English ManagerBench quote](https://aniccaai.com/managerbench#compare) as the main comparison button and place a smaller [Japanese quote link](https://aniccaai.com/managerbench/ja#compare) below it. Keep quote forms and pricing on the destination pages.

[Braintrust pricing](https://www.braintrust.dev/pricing) separates free AI evaluation tools from custom enterprise pricing with a contact link. No public quote conversion figure was available for this layout. Limit the trial to two service cards. Monitor existing inquiry counts by service, without attributing inquiries to the catalog or treating them as sales.

## Inquiry notification receipts

Validate a single reply address before saving or notifying. Do not silently truncate or strip invalid characters. Preserve the existing successful response for a stored request even if the notification fails. Report `email_failed` for rejection or missing configuration, null for an uncertain transport outcome, and `email_recorded` for the separate notification receipt. Never retry a submission to recover a notification.

Store one notification receipt linked to the saved ID in the same private store. Do not rewrite the inquiry. The existing count endpoint with `&by=email` reads keys only and returns anonymous cumulative totals for `sent` (provider accepted), `error`, `not_configured`, `unknown` (transport uncertainty), and `unverified` (no receipt, including older records). `failed_24h` counts error and missing configuration over the last 24 hours. Unreadable or inconsistent receipts leave the breakdown unavailable. No address, ID, body, or service error leaves this aggregate. The existing company watchdog reads it without sending or replaying any message.

Keep valid ASCII IDN labels (for example, `user@example.xn--q9jyb4c`). Once the primary save succeeds, origin accounting, mail, the notification receipt and Slack share a three-second deadline. Keep HTTP 200 and the saved ID on timeout. An unfinished send stays unknown. An unconfirmed receipt stays unrecorded. Do not start a receipt write after timeout or retry after a lost response.
