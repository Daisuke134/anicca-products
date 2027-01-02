import type { Metadata } from 'next';

// GEO parity (audit 2026-11-22: this privacy page scored 79/100 with
// meta has_canonical=false / canonical_url empty, brand_entity
// has_about_link=false and google_ai G-CANONICAL fail 0/3). The
// canonical is this page's own real URL; the RSS type and og:image
// mirror app/layout.tsx (the real /feed.xml and the real app icon,
// 1024x1024, already the Organization logo in public/ai/summary.json).
// Title is unchanged; the description is app/layout.tsx's
// SITE_DESCRIPTION verbatim, which is the description this page
// already serves via the layout, so nothing about the policy
// text or its facts changes.
const PRIVACY_DESCRIPTION =
  'Anicca is a company run entirely by AI agents. Its products quietly take suffering off your plate: Life Manager for your time, and Anicca, an iPhone app aiming at simulation-based intervention.';

export const metadata: Metadata = {
  title: 'プライバシーポリシー | Anicca',
  description: PRIVACY_DESCRIPTION,
  alternates: {
    canonical: 'https://aniccaai.com/privacy/ja',
    types: { 'application/rss+xml': 'https://aniccaai.com/feed.xml' },
  },
  openGraph: {
    title: 'プライバシーポリシー | Anicca',
    description: PRIVACY_DESCRIPTION,
    url: 'https://aniccaai.com/privacy/ja',
    type: 'website',
    images: [
      {
        url: 'https://aniccaai.com/anicca-app-icon.png',
        width: 1024,
        height: 1024,
        alt: 'Anicca app icon',
      },
    ],
  },
};

export default function PrivacyJA() {
  return (
    <main className="container mx-auto max-w-3xl px-4 py-24">
      <h1 className="text-3xl font-bold text-foreground">プライバシーポリシー</h1>
      <p className="mt-6 text-muted-foreground">
        本ポリシーは、iOSアプリ「Anicca」（以下「本サービス」）において、個人情報を含むユーザーデータをどのように取り扱うかを定めるものです。
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">1. 事業者情報</h2>
      <p className="mt-3 text-muted-foreground">成田 大祐（個人事業主） / keiodaisuke@gmail.com</p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">2. 適用範囲</h2>
      <p className="mt-3 text-muted-foreground">
        本ポリシーは、本サービスおよびサポート対応に適用されます。また、本ポリシーへリンクする当方のWebページにも適用されます。
        バージョン1.13.0以降では、AIチャットと音声通話は利用できません。これらの機能と研究参加の説明は旧版に適用されます。
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">3. 取得する情報</h2>
      <ul className="mt-3 list-disc pl-6 text-foreground space-y-2">
        <li>デバイス識別子（identifierForVendor / device-id 等）</li>
        <li>Sign in with Apple を利用する場合のアカウント情報（Appleのユーザー識別子。メール/氏名は提供された場合のみ）</li>
        <li>アプリ内の設定・嗜好（例：選択した問題、言語設定など）</li>
        <li>旧版のAIチャットで送ったメッセージ、直近の会話、アニッチャの返信</li>
        <li>プロフィール（ツイン）の作成・更新に使う情報。睡眠、朝の過ごし方、気分、頼れる人、生活リズム、性格に関する回答や、面談で入力した目標などが含まれる場合があります。</li>
        <li>アプリの利用状況（例：オンボーディング進捗、ペイウォール表示、通知の反応などのイベント）</li>
        <li>バージョン1.13.0から、アプリの改善のため、利用者全員について、修行の種類や、初日の案内などで長老の問いに押した答え（気がかり、瞑想の経験、日中いる場所など）を利用分析に使います。バージョン1.15.5からは、初めてアプリを入れた方にアプリを知ったきっかけを尋ね、選んだ回答、または質問をスキップしたことをMixpanelに送ります。五戒を最後まで振り返ると、この分析には守れた数だけを送り、戒ごとの回答は含めません。</li>
        <li>バージョン1.15.5でも、ワークの種類や長さ、合図への反応をMixpanelに送ります。音に合わせて押すワークでは、合図から押すまでの時間（ミリ秒）や未回答も含みます。これは下記の実践記録の同期とは別の利用分析です。</li>
        <li>バージョン1.15.21から：メニューで「人と会う前に、息をひとつ」を入れ、iPhoneのカレンダーの利用を許可した方だけ、端末の中で、予定の始まる時刻と、ほかに参加者がいるか、あなたが「欠席」と答えたかを読み、始まる5分前にお知らせします。予定の名前、場所、相手の名前は使いません。予定の情報を端末の外へ送ることも、保存することもありません。「いまは違う」を押した曜日と時間帯は、端末だけに残します。メニューでいつでもやめられます。</li>
        <li>バージョン1.15.21から：「感想を送る」を押すと、評価、選んだ項目、書いたメモ、言語、アプリの版を当方のサーバーへ送り、開発担当がメールで読みます。メモに、お名前やアカウントの番号は付けません。</li>
        <li>バージョン1.15.0から：鐘の時刻を長老にまかせ、くじの説明を読んで「まかせる」を押した方には、くじで1日に一つまで、鐘を休ませることがあります。鐘ごとに、くじの番号（無作為な文字列）、鳴らす予定にしたか、鳴る確率、鐘の種類、文の番号、予定の時刻とその理由、2時間以内に修行したかを記録します。鳴らした鐘と休ませた鐘を比べ、鐘が役に立つかを確かめて、アプリの改善に使います。つらいと答えた日は休ませません。時刻を手動で設定している間は、くじを行いません。</li>
        <li>バージョン1.15.0から、AIが次の日の鐘、説法、瞑想を計画します。日次計画は初期設定で有効です。鐘の案内で「今はしない」を選ぶと、新しい依頼を止めます。自動の時刻を保存するだけでは再開しません。日次計画は利用分析、実践記録の同期、モデル学習とは別です。同期や学習がオフでも、計画が有効なら端末から当方のサーバーへ、およそ1日に一度、気がかり、瞑想の経験、よくいる場所について選んだ答え、始めてからの日数、最近の修行の時刻・種類・長さ、時刻ごとの鐘の数と返事の数、聞いた説法、アプリの言語、時差を送ります。</li>
        <li>日次計画に使う五戒の記録は、今日を含む7日間のうち、五つすべてに答えた日ごとの守れた数です。対応版では、今日がつらい日かどうか、この7日間の気づきと善行の回数、瞑想の合計時間（分）、守れた戒の合計数、各実践の連続日数も送ります。五戒の連続日数は、五つすべてを守れた日を数えます。名前、日誌の本文、自由記述、戒ごとの回答は計画の依頼に含めません。つらい日は鐘を減らし、瞑想を短くします。計画に使われた教え、鐘の数、瞑想の種類と長さ、AIモデルの名前も記録します。</li>
        <li>週の法話（提供開始後）：説明を読んで、あらためて週の法話を長老にまかせることに同意した方だけが対象です。日次の計画への同意は引き継ぎません。この設定を初めてオンにした日や再びオンにした日は、端末が法話を選びます。翌日以降、利用時に条件がそろえば、AIがその日から7日分の法話を、録音済みのものから一日一話ずつ選びます。鐘を鳴らすかどうかや時刻、瞑想の長さは端末で決めます。まかせるのをやめると、新たな依頼は止まります。時刻を自分で決めている間や、つらいと答えた日も依頼しません。</li>
        <li>週の法話を選ぶため、アプリは当方のサーバーに、選んだ気がかり、アプリの言語、つらい日ではないこと、現地の日付を求めるための時差と、昨日までの7日分の記録を送ります。各日の記録は、座った時間と歩いた時間の合計（分）、善行の記録の有無、五戒すべてを振り返った場合に守れたと答えた数です。不明な値は不明のまま扱い、7日間に記録がなければ依頼しません。</li>
        <li>サブスクリプション状態（App Store / RevenueCat により管理される情報）</li>
        <li>サポート対応（問い合わせメール等）</li>
      </ul>

      <h3 className="mt-6 text-lg font-semibold text-foreground">長老の部屋での振り返り</h3>
      <p className="mt-3 text-muted-foreground">
        振り返り機能がある版では、7日目と30日目を目安に、初日と比べた心の重さを尋ねます。答えずに進めます。どれを選んでも、質問と返事は同じです。
      </p>
      <p className="mt-3 text-muted-foreground">
        答えた後に「送ってよい」を押した時だけ、回答を端末の外へ送ります。答えずに進んだ時、途中で閉じた時、「送らない」を押した時は、質問の表示記録も回答も送りません。このボタンがない版と一般のTestFlightでは、振り返りについて何も送りません。検証専用版では、このボタンを表示することがあります。
      </p>
      <p className="mt-3 text-muted-foreground">
        「送ってよい」を押すと、どの質問か（7日目か30日目）、4つの選択肢のうち選んだもの、質問が表示された時刻をMixpanelに送ります。この記録には、ほかの利用状況の記録と同じく、利用者ID、利用セッション、アプリの版、言語、地域などが付きます。悩みの名前や自由記述は含めませんが、上に書いた初日の答えの記録と同じ利用者IDが付きます。
      </p>
      <p className="mt-3 text-muted-foreground">
        回答は、心の重さが変わっているかを知り、アプリを改善するために数えます。回答をアプリの効果の証明には使いません。
      </p>
      <p className="mt-3 text-muted-foreground">
        取り消すには、送った時と同じ端末とアカウントで、アプリのメニューの「送った答えを取り消す」を押してください。Mixpanelの利用者情報に印を付け、印が届いた後の集計から、その回答を外します。すでに送った記録そのものは、この操作では消えません。削除を請求する場合は第11項をご覧ください。
      </p>

      <h3 className="mt-6 text-lg font-semibold text-foreground">実践記録の同期とモデルの学習</h3>
      <p className="mt-3 text-muted-foreground">バージョン1.15.5には実践記録の同期機能がありません。1.15.31で導入した「実践の記録をサーバーに保存」は、対応版の初期設定でオンです。アプリのメニューから変更できます。</p>
      <p className="mt-3 text-muted-foreground">オンの間は、端末にある過去の日誌と新しい記録を、AniccaのアカウントまたはゲストIDに紐づけてRailwayのPostgreSQLデータベースに保存します。瞑想時間、五戒の戒ごとの回答、善行と気づきの回数、夜の振り返り、現地の日付、記録時刻、言語・地域、アプリの版・ビルド・配布区分を含みます。過去分など日付しか分からない記録では、実際の時刻と区別します。この同期に会話や自由記述は含みません。</p>
      <p className="mt-3 text-muted-foreground">計時した実践の同期にも対応する版では、新しい瞑想やワークごとに種類、開始時刻、所要時間、完了か中断か、合図の回数を保存します。最初の200回までの合図について、合図を基準にした反応時間（ミリ秒）、先押し、未回答を記録します。</p>
      <p className="mt-3 text-muted-foreground">サーバーでは、認証した本人用に日誌と計時結果を別々に集計します。五戒は回答数と守れた数を分けます。指定日を集計の最終日とし、指定がなければ最新の記録日を使います。その日を含む7日間とその前の7日間の合計、完了した瞑想の連続日数、14日間のワーク別の反応をまとめます。日誌の修正で瞑想の回数は増えません。先押しと未回答は平均反応時間から除きます。</p>
      <p className="mt-3 text-muted-foreground">「モデルの学習にも使う」は初期設定でオフです。本人用の集計に学習の許可は不要です。学習の対象は、別途許可している間に学習可として送った記録に限ります。学習用データでは五戒の個別回答を除き、回答数と守れた数を使います。学習をオフにすると、撤回がサーバーに届いた後の学習から過去の記録も除外します。</p>
      <p className="mt-3 text-muted-foreground">保存をオフにするかアカウントを削除すると、サーバー上の実践記録を削除します。保存をオフにすると、未送信の記録を送信待ちから外します。再送を防ぐために撤回した同意の識別子は残します。オフライン中の記録や削除依頼は端末で保留し、通信が戻ると送ります。保存をオフにしても、端末内の集計とワークの反応を含む利用分析は続き、研究参加への同意は変わりません。</p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">4. 主な取得方法</h2>
      <ul className="mt-3 list-disc pl-6 text-foreground space-y-2">
        <li>ユーザーがアプリに入力した情報</li>
        <li>ユーザーの操作により自動生成されるイベント/ログ</li>
        <li>App Storeおよびサブスクリプション基盤（RevenueCat）から取得する情報</li>
        <li>サポート窓口への問い合わせ内容</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-foreground">5. 利用目的</h2>
      <ul className="mt-3 list-disc pl-6 text-foreground space-y-2">
        <li>本サービスの提供・改善</li>
        <li>プロフィールを利用する機能では、回答や目標に合わせて返信を作ります。旧版の音声通話と研究参加については第6項と第7項をご覧ください。</li>
        <li>ユーザーが許可した通知の配信と、改善のための利用状況分析</li>
        <li>サブスクリプション状態の管理</li>
        <li>不具合解析、セキュリティ対策</li>
        <li>問い合わせ対応および重要なお知らせの送信</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-foreground">6. 第三者提供・委託</h2>
      <p className="mt-3 text-muted-foreground">
        本サービスの提供に必要な範囲で、以下の事業者へ情報を送信する場合があります。
      </p>
      <ul className="mt-3 list-disc pl-6 text-foreground space-y-2">
        <li>Apple（App Store課金、Sign in with Apple、SKAdNetworkアトリビューション等のプラットフォーム機能）</li>
        <li>RevenueCat（サブスクリプション/エンタイトルメント管理）</li>
        <li>PostHog（アプリを開いているときの通知の受信や、通知の開封を計測します。通知の送信から開封までを照合するため、アプリで使っていた識別子をサーバー上のプロフィールの識別子と関連づけることがあります）</li>
        <li>Mixpanel（プロダクト分析）</li>
        <li>Singular（旧版のモバイル計測・流入元の分析用。バージョン1.12.9でアプリからSingular SDKを削除しました）</li>
        <li>Railway等（APIホスティング、運用ログ）</li>
        <li>長老が一日を考えるためのAIの提供元（バージョン1.15.0から）：OpenRouterと、そこから依頼を受けるAnthropic。第3項の日次計画の情報は、時差を除き、当方のサーバーから両社に渡します。つらい日かどうか、実践の集計、連続日数も含みます。名前、アカウントや端末の識別子は渡しません。</li>
        <li>週の法話では、設定された接続先やモデルが当方の指定と異なる場合、AIには新たに依頼しません。OpenRouterを通じてAnthropicに渡すのは、選んだ気がかり、言語と第3項の7日分の記録だけです。日付、時差、つらい日かどうか、名前、アカウントや端末の識別子、戒ごとの答え、日記や自由に書いた文は渡しません。</li>
        <li>旧版のAIチャットで利用するAIモデルの提供元。AIチャットに同意すると、通常のテキストチャットではメッセージ、言語、直近の会話を当方のサーバーに送ります。返信を作るため、当方からAIモデルの提供元にこれらを送る場合があります。プロフィールは別途同期します。プロフィールを利用する機能では、関連する情報も提供元に送る場合があります。初期設定の氏名・年齢・性別の欄はチャットの送信項目から除外します。ご自身でメッセージに書いた情報は、その一部として送信されます。</li>
      </ul>

      <h3 className="mt-6 text-lg font-semibold text-foreground">旧版で音声通話が利用できる場合</h3>
      <p className="mt-3 text-muted-foreground">
        通話にはAIチャットへの同意に加え、Appleでのサインイン、音声送信への同意、iPhoneのマイク使用許可が必要です。
        通話中は、返答を作るためにマイクの音声をOpenAIにリアルタイムで送ります。カメラは使いません。
        周りの人の声が入る場合は、事前にその方の同意を得てください。
      </p>
      <p className="mt-3 text-muted-foreground">
        通話を終了しても同意は残ります。同意とマイクの許可が有効な間は、電話アイコンを押すと確認画面なしで通話が始まることがあります。
        通話画面の「音声送信への同意を取り消す」を押すと、この端末での通話がすぐに止まります。アカウントへの反映には通信が必要です。反映後の通話には改めて同意が必要です。
        マイクの許可はiPhoneの設定でも変更できます。
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">7. 研究への参加（任意）</h2>
      <p className="mt-3 text-muted-foreground">
        この項は旧版の研究参加についての説明です。バージョン1.13.0以降にはこの研究の参加設定がなく、この研究に新しい記録を送りません。第3項の実践記録の同期、モデル学習の許可、鐘のくじはそれぞれ別の設定です。鐘のくじはアプリ内で同意した場合にだけ始まります。
        前のバージョンでは、研究参加は初期設定ではオフです。参加しなくてもアプリを使えます。参加すると、アニッチャが返信するか返信しないかを決めた後の反応を調べます。
        記録の対象は、返信の表示、通知の配信や開封、あなたの返信や目標に向けた行動の完了、返信を読んだ後の気持ちの変化についてご自身で送った評価などです。
      </p>
      <p className="mt-3 text-muted-foreground">
        アプリはこれらの出来事をIDで結び、種類、時刻、同意状況、会話回数、アプリの版、応答の選び方、回答と会話回数から計算した符号（ハッシュ）を送ります。
        一部のバージョンでは、面談で入力した目標などの自由記述もハッシュの計算に使います。研究記録には氏名やメッセージ・目標の本文を含めません。
      </p>
      <p className="mt-3 text-muted-foreground">
        アプリのメニューで研究参加をオフにすると、この端末で使用中のアカウントまたはゲストについて、新しい研究記録を止め、未送信の通常の研究記録を破棄します。同じ端末の別のアカウントには影響しません。
        端末に残るIDについては、過去の記録の研究利用を止める申請が送信待ちになります。送信には通信環境と同じアカウントまたはゲストの識別情報が必要です。
        再参加できない場合があります。同意を取り消しても過去の記録は自動的には削除されません。削除を請求する場合は第11項をご覧ください。
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">8. 取得しない情報</h2>
      <p className="mt-3 text-muted-foreground">
        本サービスは、HealthKitデータ、モーション/アクティビティデータ、スクリーンタイムデータにはアクセスしません。
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">9. 保存期間と削除</h2>
      <ul className="mt-3 list-disc pl-6 text-foreground space-y-2">
        <li>振り返りでは、同じ質問を繰り返さないよう、どの節目の質問をいつ表示したかを端末に記録します。回答を送った場合は、取り消せるように、質問番号と送った時の利用者IDも端末に記録します。「重くなった」を選ぶと、共有の有無にかかわらず、つらい時の案内を表示し、その日付を端末に記録します。端末内の記録を消しても、すでにMixpanelに送った記録は削除されず、メニューからの取り消しもできなくなります。削除を請求する場合は第11項をご覧ください。</li>
        <li>ゲストの識別子や直近のチャット履歴は端末に保存します。プロフィールは、本人を区別するための符号に紐づけてサーバーに保存する場合があります。</li>
        <li>通話と利用上限を管理するため、アカウントごとに同意の状態、同意文の版、更新時刻、通話ID、通話の処理状況を記録します。音声送信への同意を取り消しても、これらの記録は自動的には削除されません。</li>
        <li>研究記録の送信待ちは端末でアカウント・ゲスト別に保存します。サーバーでは受信した記録を本人ごとの符号に紐づけます。撤回を受け付けると、その符号に紐づく記録を研究集計から除外します。</li>
        <li>長老が考えた一日の計画：本人ごとの符号に紐づけて、サーバーに約30日保存し、その後削除します。最新の計画は端末にも保存します。</li>
        <li>週の法話の予定は、選んだ日を含む7日間有効です。サーバーには本人ごとの符号とともに、開始日、時差、言語、予約状況、選んだ法話の順序を約30日保存します。30日を過ぎた記録は、次にサーバーが新しい計画を保存するときに削除します。</li>
        <li>法話を見た後に修行した日を比べるため、初めて表示した日時、法話の選び方（AI、端末など）、その時点の善行の数と五戒の振り返りを終えたかどうか、その日の表示後に行った修行の有無を端末内だけに記録します。直近28暦日分を残し、使わない間に期限を過ぎた分は次にこの記録を使うときに整理します。まかせるのをやめると、端末の週の法話の予定と比較記録を消します。</li>
        <li>当方が負担するAIの費用を集計するため、依頼時刻、モデル、利用量と費用を、本人の識別子や回答、修行の記録を含めずに残します。月ごとの利用人数を数えるため、別に本人ごとの符号と依頼回数を協定世界時（UTC）の当月と前月分だけ集計に使います。古い分は次のサーバー起動時、計画の依頼受付時または消去処理時に削除します。アカウントを削除すると、本人の予約・計画と月別の本人記録を削除します。本人を識別しない費用の記録は残ります。</li>
        <li>認証トークン（存在する場合）：端末内に保存され、ログアウトまたは無効化時に削除されます</li>
        <li>サポート履歴：対応および記録のため合理的な期間保管します</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-foreground">10. 安全管理措置</h2>
      <ul className="mt-3 list-disc pl-6 text-foreground space-y-2">
        <li>安全な通信（HTTPS/TLS）</li>
        <li>適切なアクセス制御および運用監視</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-foreground">11. 利用者の権利</h2>
      <p className="mt-3 text-muted-foreground">
        ユーザーは自身の情報の開示・訂正・利用停止・削除を請求できます。keiodaisuke@gmail.com までご連絡ください。
      </p>

      <h3 className="mt-6 text-lg font-semibold text-foreground">アカウント削除（iOS）</h3>
      <p className="mt-3 text-muted-foreground">
        アプリにアカウント削除機能が提供されている場合、アプリ内のアカウントセクションから削除を完了できます。
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">12. クッキー等</h2>
      <p className="mt-3 text-muted-foreground">
        ランディングページでは分析用Cookieは使用しません。aniccaai.com ではファーストパーティのクッキレス計測（ページパスとファネルイベントの集計のみ）を行い、IPアドレス・端末識別子・個人プロファイルは保存しません。
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">13. 未成年者の利用</h2>
      <p className="mt-3 text-muted-foreground">13歳未満の方は保護者の同意がない限り本サービスを利用できません。</p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">14. 法令等の遵守</h2>
      <p className="mt-3 text-muted-foreground">個人情報保護法その他関連法令・ガイドラインを遵守します。</p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">15. 改定</h2>
      <p className="mt-3 text-muted-foreground">改定する場合は本ページで告知し、重要な変更はアプリ内通知等でお知らせします。</p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">16. 問い合わせ</h2>
      <p className="mt-3 text-muted-foreground">keiodaisuke@gmail.com までご連絡ください。</p>

      <p className="mt-10 text-muted-foreground">
        <a href="/about/ja" className="underline">Aniccaについて →</a>
      </p>

      <p className="mt-12 text-right text-sm text-muted-foreground">最終更新日: <time dateTime="2027-01-02">2027年1月2日</time></p>
    </main>
  );
}










