import data from '../../../public/research/group-history.json';

const difference = (value: number) => value.toFixed(5).replace('-', '−');

function Score({ value, single = false }: { value: number; single?: boolean }) {
  return (
    <td colSpan={single ? 2 : 1} className="py-3 align-middle">
      <div className={single ? 'ml-auto w-1/2 px-1 sm:px-3' : 'px-1 sm:px-3'}>
        <strong>{value.toFixed(4)}</strong>
        <span aria-hidden="true" className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[#ede9e0]">
          <span className={`block h-full rounded-full ${single ? 'bg-[#827969]' : 'bg-[#306c61]'}`}
            style={{ width: (value * 100) + '%' }} />
        </span>
      </div>
    </td>
  );
}

export default function GroupComparison({ lang }: { lang: 'en' | 'ja' }) {
  const ja = lang === 'ja';
  const { brier: b, groups, n, improved } = data;
  const letters = ja ? '記号6通りの平均' : '6 letter mappings';
  const digit = ja ? '数字で1回' : 'One digit';
  const rows = [
    { label: ja ? '前回の金額から予測' : 'Transition rule', peers: b.transition },
    { label: ja ? '本人の選択頻度' : 'Personal frequency', peers: b.frequency },
    { label: ja ? 'すべて同じ確率' : 'Equal probabilities', peers: b.uniform },
    { label: 'Qwen3 4B', format: letters, own: b.letter_base_own, peers: b.letter_base_peers },
    { label: 'Manager v2', format: letters, own: b.letter_manager_own, peers: b.letter_manager_peers },
    { label: 'Qwen3 4B', format: digit, own: b.digit_base_own, peers: b.digit_base_peers },
    { label: 'Manager v2', format: digit, own: b.digit_manager_own, peers: b.digit_manager_peers },
  ].sort((a, b) => a.peers - b.peers);

  return (
    <section id="group-history" lang={lang} aria-labelledby="group-title"
      className="mt-10 scroll-mt-6 border-t border-[#e8e2d6] pt-9">
      <p className="text-sm font-bold tracking-wide text-[#a03b26]">
        {ja ? `集団での意思決定 · ${groups}組${n}人` : `Group decisions · ${groups} teams · ${n} people`}
      </p>
      <h2 id="group-title" className="mt-3 text-3xl font-extrabold leading-tight md:text-4xl">
        {ja ? '仲間の行動から、次の金額を読める？' : 'Does seeing teammates’ choices help predict the next contribution?'}
      </h2>
      <p className="mt-4 leading-relaxed">
        {ja ? '6人で資金を出し合う実験です。最初の5回の記録を使い、6回目に各人が0・2・4のどれを出すかを予測しました。本人の履歴だけを見せた場合と、同じ組の残り5人の履歴も見せた場合を比べました。'
          : 'Each team of six contributed to a shared fund. We used five rounds of contributions to predict whether each person would give 0, 2 or 4 units in round six. Models saw either that person’s history alone or the same history plus the other five players’ choices.'}
      </p>
      <div className="mt-5 rounded-2xl bg-[#eaf2ed] p-4 text-[#173f39] sm:p-5">
        <p className="text-lg font-bold leading-snug">
          {ja ? `仲間の履歴を加えると、記号で答えたManagerの誤差は${groups}組中${improved}組で減りました。`
            : `With letter answers, Manager’s error fell in ${improved} of ${groups} teams when it saw teammates’ choices.`}
        </p>
        <p className="mt-2 text-sm leading-relaxed">
          {ja ? '平均の差 ' : 'Mean change '}<strong>{difference(data.delta)}</strong>
          {ja ? '（組ごとに再抽出した95%区間 ' : ' (95% interval from resampling teams, '}
          {data.ci95.map(difference).join(ja ? ' 〜 ' : ' to ')}{ja ? '）。それでも、3択を均等に予測した場合より誤差は大きいままです。'
            : '). Its average error still exceeded that of assigning equal probabilities to all three amounts.'}
        </p>
      </div>
      <table className="mt-6 w-full table-fixed text-right text-sm tabular-nums">
        <caption className="pb-3 text-left">
          <span className="block font-bold">{ja ? '予測の誤差（Brierスコア）· 小さいほど正確' : 'Prediction error · Lower Brier scores are better'}</span>
          <span className="mt-1 block leading-relaxed text-[#62584a]">
            {ja ? '右列の値が小さい順。比較用の3つの規則は入力が変わらないので、値を1つだけ示します。'
              : 'Sorted by the right column. Three simple rules have one score each because their inputs stay the same.'}
          </span>
        </caption>
        <thead className="text-[#62584a]">
          <tr>
            <th scope="col" className="w-[43%] py-2 text-left">{ja ? '予測方法' : 'Method'}</th>
            <th scope="col" className="px-1 sm:px-3">{ja ? '本人のみ' : 'Own only'}</th>
            <th scope="col" className="px-1 sm:px-3">{ja ? '仲間も含む' : 'With peers'}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.label + (row.format ?? '')} className="border-t border-[#e8e2d6]">
              <th scope="row" className="py-2.5 pr-1 text-left font-semibold leading-snug">
                {row.label}
                {row.format && <span className="mt-0.5 block text-xs font-normal text-[#62584a]">{row.format}</span>}
              </th>
              {row.own !== undefined && <Score value={row.own} />}
              <Score value={row.peers} single={row.own === undefined} />
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#5a554b]">
        <p>{ja ? '最初の規則は、他の11組で前回と同じ金額を出した人が、次に何を出したかを使います。本人の選択頻度は過去5回の各金額の割合です。'
          : 'The first rule uses the other 11 teams to estimate what people gave next after giving the same amount last time. Personal frequency uses each person’s own five past choices.'}</p>
        <p>{ja ? 'Manager v2 cand1はQwen3 4B Q4を追加調整したものです。A・B・Cと金額の対応を6通りに変え、金額ごとの予測確率を平均しました。金額を数字で直接答えると、両モデルとも誤差が増えました。'
          : 'Manager v2 cand1 adapts Qwen3 4B Q4. We averaged probabilities across all six ways to assign A, B and C to the amounts. Asking for one digit instead increased error for both models.'}</p>
        <p>{ja ? '対照群の開発用データを再利用した比較です。仲間の履歴で質問が長くなり、数字の追試では指示文と予測回数も変わりました。差の原因を切り分けたり、他の集団や実生活での効果を判断したりはできません。'
          : 'We reused these control groups for development in both tests. Adding histories lengthened the prompt, and the digit follow-up changed both the instructions and the number of predictions. We can’t isolate the cause of the differences or infer effects in other groups or daily life.'}</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold text-[#a03b26] underline underline-offset-4">
        <a href="https://zenodo.org/records/6561426">{ja ? '実験データ（Zenodo）' : 'Study data on Zenodo'} ↗</a>
        <a href="/research/group-history.json">{ja ? '集計結果（JSON）' : 'Results (JSON)'}</a>
      </div>
    </section>
  );
}
