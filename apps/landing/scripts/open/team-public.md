# BOARD-PUB

→ Daisuke134/anicca-ops team/OPEN-PAGE-V2.md「公開チーム集計」「公開済みの項目別更新」

既存の `open-metrics.yml` は main の前回公開値に対して検証済みの提供元別集計と新しい工程集計、10媒体の匿名の学習集計を反映する。学習集計は事前登録を配信実績から除き、最終配信日を保持する。公開ファイルに個票・内部の識別子・個別の時刻を載せない。会計時刻を保持し、元のボード・個別記録を公開しない。push の応答が途切れた場合は事前に控えたコミットとリモート main を照合する。一致は受理済みとして配信し、変更なし・確認不能は再送せず失敗とする。別の更新で main が進んだときだけ再判定する。変更がある場合の配信は既存の `netlify-deploy.yml` に限定する。

経路の集計は全体の接続区分別件数と実測有無の件数だけを使い、グラフの作成時刻と経路別集計の観測時刻を区別する。 既存の配信処理は検査済みの `surface-summary.json` を対象に含める。公開先に初期集計があるときだけ、新しい観測時刻と件数を反映する。

Only the generation time and numeric overall score are public in company-score.json.

For HAS_OBSERVATION, publish only the number of links from Response to MetricObservation. Keep the internal IDs and individual predictions private. The public ontology reports observation time, object and relationship counts by type, and platform groups. In Git, store the reviewed counts in `public/open/ontology-graph.json/aggregate.json`. This separates the aggregate writer from direct writes to the former file. Both pull requests and production validate exactly one regular aggregate file before building. Reject links, unexpected entries, individual rows and invalid counts. Only the disposable build output becomes a single file at the existing `/open/ontology-graph.json` URL. Check the final export again before deployment.

Store the team activity snapshot in `public/open/token-survival.json/aggregate.json` as the only regular file in that directory. The build validates this package and emits a single file at `/open/token-survival.json`. Validate the same four fields again before deployment. Keep the original observation time and time zone in `updated_at_iso`. Require a positive integer `agents_total` and integer counts `activity_count` and `hp_measured_count` between zero and that total. Reject missing, invalid, future or extra data. Only a measured zero represents zero.

For checkouts with the former single file, keep a valid aggregate. Only for the known named-node format may the build reuse the last checked production aggregate. Warn and keep the actual observation time. Stop if a reading is malformed, unavailable or future-dated. Never use time of deployment as observation time. Counts attributed to platforms cannot exceed all channels or observations in each freshness category. Unattributed observations may remain. A missing measurement stays unknown. Only measured zero displays zero. The freshness denominator includes stale observations. Mark snapshots over two hours old as stale.

Check the next scheduled publication against the Git tree and public URL. A clean deployment alone cannot establish that an earlier publisher stopped or that historical revisions were removed.

The public snapshot excludes household forecasts, individual scheduled charges, internal file references and campaign identifiers from the acquisition funnel. Keep aggregate accounting totals and measured funnel totals. Apply the same projection to newly staged snapshots. The ranking and transparency labels must wrap within the card at 320 CSS pixels.

For a partial metrics.json refresh, check that each changed source is newer. Run the coverage comparison in anicca-ops team/scripts/open/check_revenuecat_coverage.py against the served baseline before replacing RevenueCat charts. Preserve app segmentation and previously observed series. Keep the accounting source time and MRR history unchanged when refreshing only the chart, Postiz and Stripe sections. Show the export time separately. Unavailable sources stay unavailable.

Apply the internal path filter to nested keys and values, including relative accounting and file references. Preserve external URLs with public path segments. Do not list excluded sections as preserved when refreshing a snapshot.

Apply the same restrictions to the intervention, twin, simulation and marketplace snapshots. Only report the timestamp and simulation counts for transparency. Marketplace output includes the timestamp, the number of rows in the listing sample and separately reported platform counts. Keep accounts, individual listings, candidate text and operational notes out of these feeds. Treat missing counts as unknown.

The simulation audit feed retains the latest preregistration time and seven counts. Omit individual synthetic profiles, candidate text, examples and intervention records.

Count only self-reported activity in the two hours ending at collection. Exclude future records and keep earlier valid reports for the same worker. Show activity coverage and quota coverage independently against the same positive team size. Retain a measured zero. A missing, negative or out-of-range reading makes only that reading unknown. A missing or future collection time invalidates both readings.

Use the simulation and twin snapshots’ own observation times. A newer intervention sample cannot refresh the twin timestamp. Show STALE after two hours, preserve the observation time, and mark missing or future timestamps as unknown. An old or unknown twin observation cannot establish a running daemon.

Replace social_accounts at every depth with social_summary. Count source accounts and report only total and measured for followers, likes, comments, posts and impressions_7d. Use nonnegative safe integers, preserve measured zeros, and leave totals unknown without observations. Strip individual rows and unexpected fields even when a legacy collector or a precomputed summary supplies them. Reapplying the projection must preserve the same summary.

Stage intervention-loop.json from the public fields only. The Jetstream sample contains window_seconds, messages_seen, posts_seen, en_posts_seen, distress_signals and signals_per_min. Keep positive whole seconds, nonnegative safe integer counts and a finite nonnegative rate. Preserve measured zeros independently and leave missing or invalid readings null. Keep the open prediction and preregistration counts. Omit classifications, derived weights, crisis flags, individual rows and free text. Only the fixed public labels may pass through.

The intervention card labels a dated Jetstream observation SAMPLED. Missing, invalid or future observation times give UNKNOWN. Keep the stale warning for old observations. A sample cannot establish channel coverage, worker status, replies, outcomes or resolved predictions. Keep those fields unknown. Restaging the current public aggregates preserves their values.

The activity panels on /open/ledger/ and /open/team/ compare the existing static /open/team/team.json with the daily counts in the products open-data branch. The existing company update publishes the same allowlisted aggregate via stage_team_ledgers, without changing the schedule. Publish only the last recorded JST timestamp and one or two calendar days of positive integer stage counts. Keep private ledgers, text, worker and task IDs out of public data and logs. The company page can still refresh when team observations are unavailable.

Use the newest valid observation and link to its source. When observation times tie, prefer the open-data recount so the two visible days roll over at midnight. Reject future timestamps, invalid days or counts, unknown keys and empty observations. Preserve the two-hour stale warning, even while the page stays open. No count establishes availability, delivery to an individual or user benefit.

Fetch each source once on initial load and once when the page returns from the background or the back-forward cache. Coalesce the events for a single return. Do not poll. Cancel the old age timer and ignore late responses from previous requests. If one source fails or times out, use the other valid observation. On resume, keep the displayed observation and its original age if all valid results are older. Accept corrections with the same timestamp. If both fail, show unknown and clear the counts and source link.

## Latest AI activity

Use the existing public company feed. Read `activity.at` with a timezone and `activity.l` rows of AI display name, status (run, near, quiet, none) and whole minutes since the last message at observation or null. Show the observation time in both languages. A claimed task does not establish that a process is running. Do not display private descriptions, unknown names, missing or future observations. After 60 minutes show the delay and suppress current status even on an open page. Keep the independent expiry of `who`. Never reset the observation on refresh. Compare activity timestamps independently across the live, static and currently rendered copies, including when page timestamps tie. Ignore malformed or future observations.
