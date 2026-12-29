# Canonical marketing deployment bridge

The canonical marketing source is `Daisuke134/life-manager/apps/landing/marketing`. Both full-site workflows pin the same `MANAGER_MARKETING_REVISION` and verify the same adapter SHA-256 during staging and overlay. The workflows stage canonical app assets, build this repository's complete static export, and then replace the allowlisted marketing routes/assets. The `/dais` and `/dais/ja` source templates are `pages/products-en.html` and `pages/products.html`; both workflows apply only those pages through `MANAGER_PRODUCTS_REVISION` after the full-site overlay and record the catalog revision in `out/manager-release.json`. The current product-catalog source revision is `d4f20b6cac5f85b5bca35e4b403423713d320d4f`. Update both workflow pins together whenever the canonical catalog changes. The duplicate Next.js catalog is not a source; never maintain a second copy of the marketing pages here.

The post-deploy smoke checks the actual HTML and any legacy page chunk using the existing tested `assertWebAppHandoff`, then checks provider health, legacy Stripe reachability and the checkout method guard. The static page does not require a nonexistent Next.js page chunk. Auto-rollback remains active.

## Anicca catalog terms

Use the same purchase guidance as the service description across product cards, machine-readable summaries and comparison pages. Distinguish the free download from optional purchases. Describe annual and lifetime amounts as U.S. App Store listings. Direct readers to the Apple purchase screen for current options and eligibility. Avoid a single asserted weekly price or a claim that monthly plans are unavailable.

The creator brief at `/anicca-mobile` uses the same purchase guidance as `/products/`. Its offer and FAQ follow the [U.S. App Store listing](https://apps.apple.com/us/app/id6755129214) for minimum iOS compatibility (16.6 or later). Use the [U.S. listing title and canonical URL](https://apps.apple.com/us/app/anicca-nudges-streaks/id6755129214) for the FAQ, video search prompt and store links. Preserve the app ID and tracking parameters.

## Manager homepage publication

The earlier homepage story from PR #733 is already live; this is a separate research-progress update. Life Manager PR #8940 merged into main at `f1926301087199fd319d60a36769ce27dc517e12` on 2026-10-25. It adds current population-synthesis results, partial E16 evidence, the 90-evaluation EBA landscape, behavior-change and persuasion research, Humans& references, and the existing 67-article library while distinguishing measured engineering results from unproven human effects. At the start of this publisher PR, production still serves the previous full-site marketing pin `510d0ba5bffe6784e77fb605779d7754a642e370`; this candidate must not be described as live until the Netlify deployment and public readbacks pass.

The Manager article installer/content remain independently pinned at `9a60b49e4bd4d288a491f0fb026af74e933c7eba` / `ec903aa16ce2683f59a7a10e67b6cdc994c722ec`. The 67 existing articles are not republished by this homepage update. Homepage readback does not prove every article destination, behavior-change effect, traffic, installs, or revenue.

PR #739 merged as publisher main `559833f95eb07f974ae91ccba0d54315fe6bd48a`. Netlify Deploy (Landing) run [#869](https://github.com/Daisuke134/anicca-products/actions/runs/40187310935) succeeded; Netlify deploy `6adde2d512f600b350f31ca6` went live at `https://aniccaai.com`, and the existing post-deploy money-path smoke passed. Direct production GETs after deployment returned HTTP 200 for `/`, `/en`, `/ja`, and `/blog/manager`. Both homepage locales show the 441,570-household result, EBA, Ampersand, Persimmon, Boba, and the 67-article library; the old learning-branch link is absent. The archive renders 67 article destinations, and the homepage's featured Manager article links plus representative archive links return HTTP 200. Public `/manager-release.json` confirms canonical Life Manager marketing revision `f1926301087199fd319d60a36769ce27dc517e12`. This verifies publication and reachability only; behavior-change effects, traffic, installs, and revenue remain unmeasured. Local builds or a merged pin alone are not production publication.
## Published app discovery

Help readers of the Anicca entry in `public/llms-apps.txt` find the 21 stories on our website adapted from Anicca’s AI elder video scripts. Following the [Dhamma.org Q&A](https://www.dhamma.org/en/about/qanda) layout, keep reading links alongside the app listing. Link once to each English and Japanese index from [llms.txt](public/llms.txt). Keep the FAQ, purchase terms, tracked App Store link and all other listings unchanged. These checks establish discoverability in the directory. Any effect on AI recommendations remains unmeasured.

The publisher's topic-first `/blog` index renders the existing `AppDiscovery` immediately before `MediaFooter`, using all six canonical published apps in their existing Anicca-first order. Preserve the legacy import literal required by the pinned Manager adapter. `public/llms.txt` lists Daily Dhamma, Sleep Reset and STUDIO CHERIE with the same introduction links, Store identities and product facts; existing unpublished-product labels remain explicit.

Acceptance: the existing Manager adapter remains repeatable, landing CI and the existing Netlify production build pass, and official HTTP readback confirms the homepage research update and all six introduction/App Store destinations. The Manager research collection retains its independent article source pin. These checks establish publication and reachability; traffic, installs and revenue impact remain unmeasured.

## Homepage entity schema + Markdown negotiation (2026-11-17)

GeoReady audit (score_version 2) measured the homepage at 71/100 with schema 7/14 and brand_entity 4/12: `pages/en.html` carried only a WebSite JSON-LD block, so the Organization/SoftwareApplication entities the root layout declares never reached `/` or `/en`. Canonical fix in Daisuke134/anicca PR #9377 (merged as `9fcad256f37d6e86958794e371c5d863030ad1de`, the current pin above): `pages/en.html` now ships the same Organization + SoftwareApplication `@graph` block as the root layout (verified sameAs only: GitHub + App Store; contactPoint contact@aniccaai.com), and the title/og:title lead with the brand (`Anicca — an AI lab to end suffering: ...`). The route-manifest sha256 for `pages/en.html` was refreshed for both export paths.

Markdown content negotiation for `/` and `/en` is served by the regular Netlify Function `netlify/functions/markdown-home.mjs`, reached through forced `[[redirects]]` rewrites in both netlify.toml files (the same pattern as `/apple-rss/*`): requests with `Accept: text/markdown` receive a Markdown rendering of the homepage (kept in step with `pages/en.html`); all other requests receive the static homepage asset unchanged. An Edge Function version (`netlify/edge-functions/markdown-home.js`, same behavior) also exists, but the GHA manual deploy (`netlify deploy --dir=out --functions=netlify/functions --no-build`) did not activate it in production (measured 2026-11-17 on deploy 6afbdf6f of commit 877de0de0: `Accept: text/markdown` kept returning text/html), while regular functions deploy reliably through the explicit `--functions` flag — hence the function + rewrite is the operative mechanism, and the edge function is kept as a no-conflict duplicate (it would run first with identical behavior if a future deploy path activates it). Netlify redirect rules cannot condition on the Accept header (Country/Language/Role/Cookie only), which is why the negotiation itself lives in the function. No verified LinkedIn company page exists, so no LinkedIn URL is declared in sameAs; adding one is the remaining brand_entity/KG item if a company page is created.

## Anicca iPhone subscription copy

Free download and optional subscriptions are separate. The annual plans have no verified introductory offer. Do not promise a free trial in the landing pages, comparison tables, generated articles, or machine-readable answers. Refer readers to the App Store purchase screen for the terms available to them. Preserve other products' terms.

## Open aggregate exports

Before production upload, the ontology export contains counts by object type, relation counts between types and grouped platform statistics by category and connection state. The company score export contains only the timestamp and overall diagnostic score. Reject unexpected identifiers, individual records or invalid totals before upload.

## River game

The immutable marketing package owns #let-go on /, /en and /ja. The landing site serves /home/let-go.jpg, the original six-second frame from Anicca's own YouTube walkthrough jMWFWtwOz5s. The cue and payoff are visible together, following the same gameplay capture and the input-first demo at https://x.com/Linus_K_AI/status/2134047048433365369. No confirmed conversion benchmark. Verify the game link, image and voluntary comparison in both languages after the release. Neither visits nor video views measure relief.

The Japanese /let-go/ guide illustrates how the comparison works with fictional group averages only. It accepts no personal ratings. Positive, zero and negative examples must show the play group's reduction minus the wait group's reduction, without suggesting proven benefit. Link back to the playable game and explain the missing real-world follow-up.

Keep the dated first readout apart from the calculator. Unknown player counts and effect sizes stay unknown. Use Gallup's complete 2025 worldwide results as context only, never as a game baseline.

Only official pages with the direct game link add the game_link_click event to the existing GA4 installation. Send the same click independently to the first-party hit function with only the event name and event kind, omitting credentials and referrer. Read events.game_link_click from stats. Missing counts are unknown. Never add these counts to GA4. Report by page and session source where available in GA4. This counts outbound link clicks, never starts, unique players or benefit. Do not add player IDs, ratings, simulation results or example selections to the event.

## Stream replay and activity

The Japanese and English homepages label the full recording as a replay. Keep the broadcast status and both channel links independent of the recording. Deploy the same reviewed source in preview and production. Verify the rendered links after the overlay. For the team activity view, stage only the two-day counts and their timestamp from the existing public projection. Keep individual assignments, private evidence and identifiers out of the public tree.

## Japanese stream reflection

Use the same immutable marketing revision for staging and overlay in both workflows. Only /ja offers the optional ten-minute reflection after the stream links. Preserve its isolated inline sandbox and its network restrictions through the final instrumentation pass. The reflection must generate no analytics events or persistent records. Keep the sole implementation in the canonical marketing package.

## ManagerBench quote navigation

For both ManagerBench languages, keep the CPU and GPU ClingingBench figures separate.
Each caption and its embedded data must link to the matching frozen source and settings.
The historical 260-row replay keeps the original results, including incomplete rows.
Verify the preview and production marketing revisions together before publishing.


The English and Japanese ManagerBench pages link from the top tools to their own `#compare` section. Both sections link to `/inquiry?offer=comparison` to preselect the ManagerBench comparison in the online quote form. Verify this link in both exported pages before deployment. Keep the quote email and the simulation diagnostic link. Show a copyable email address and localized subject that match the mail link. Check the chart labels, scores and bars for horizontal overflow down to 160 CSS pixels (a 320px phone at 200% zoom). Verify the two page hashes against the marketing manifest and check the fragment on both published pages.

## Data Lab licence requests

The three email links, visible addresses and purchase FAQ on `/data` use the same company inbox as the Enterprise diagnostic. Prefill the licence subject, SKU or tier, intended use, delivery format and volume, and timeline. Keep the reminder to omit confidential and third-party personal information. Opening a draft records neither a sale nor a delivered request.

## Blog article length

The shared `/blog/[slug]` page shows a reading length only when the article supplies a valid count. Keep the existing Japanese character-count preference and word-count fallback, and use the word count for other languages. If the count is missing or invalid, omit both the length and its separator. Preserve the article, date, project and citations.

## Let Go

The static guide at `public/let-go/index.html` follows the [game specification](https://github.com/Daisuke134/anicca-ops/blob/main/games/let-go/README.md). Show the Japanese and English entry labels, distinguish the optional English evaluation from the unsaved pond reflection, and keep the observed snapshot separate from the fictional example.
