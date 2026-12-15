import data from '../../../public/research/vicens-transfer.json';

const slices = ['all', 'equal', 'unequal', 'complete', 'equal_complete'] as const;
type Slice = typeof slices[number];
type Language = 'ja' | 'en';

const fixed = (v: number) => v.toFixed(5).replace('-', '−');
const bounds = slices.flatMap(key => data[key].manager.ci95);
const limit = Math.max(1, Math.ceil(100 * Math.max(...bounds.map(Math.abs)))) / 100;
const position = (v: number) => (50 + 50 * v / limit) + '%';

function label(key: Slice, lang: Language) {
  return (lang === 'ja' ? {
    all: '全体', equal: '同額', unequal: '異なる額',
    complete: '全員の初期資金記録あり', equal_complete: '同額・全員の初期資金記録あり',
  } : {
    all: 'All teams', equal: 'Equal funds', unequal: 'Unequal funds',
    complete: 'Starting funds recorded for all', equal_complete: 'Equal, starting funds recorded for all',
  })[key];
}

function Scores({ group, lang }: { group: Slice; lang: Language }) {
  const ja = lang === 'ja';
  const { groups, n, brier } = data[group];
  const models = [
    ['Manager v2 cand1', brier.manager_own, brier.manager_peers],
    ['Qwen3 4B Q4', brier.base_own, brier.base_peers],
  ] as const;
  const rules = [
    [ja ? '開発用の遷移規則' : 'Prior transition rule', brier.transition],
    [ja ? '本人の選択頻度' : 'Personal frequency', brier.frequency],
    [ja ? '3択を均等に予測' : 'Uniform probabilities', brier.uniform],
    [ja ? '常に2を予測' : 'Always predict 2', brier.equal],
    [ja ? '直前の金額を反復' : 'Repeat last amount', brier.repeat],
  ] as const;
  return (
    <table id={'vicens-' + group} className="mt-6 w-full table-fixed text-right text-sm tabular-nums">
      <caption className="pb-2 text-left font-bold">
        {label(group, lang)} · {ja ? `${groups}組 · ${n}件` : `${groups} teams · ${n} predictions`}
      </caption>
      <thead className="text-[#62584a]">
        <tr>
          <th scope="col" className="w-[42%] py-2 text-left">Brier</th>
          <th scope="col">{ja ? '本人のみ' : 'Own only'}</th>
          <th scope="col">{ja ? '仲間も含む' : 'With peers'}</th>
        </tr>
      </thead>
      <tbody>
        {models.map(([name, own, peers]) => (
          <tr key={name} className="border-t border-[#e8e2d6]">
            <th scope="row" className="py-2.5 pr-1 text-left font-semibold">{name}</th>
            <td>{fixed(own)}</td>
            <td>{fixed(peers)}</td>
          </tr>
        ))}
        <tr className="border-y border-[#e8e2d6] bg-[#f3f0e9]">
          <th colSpan={3} className="p-2 text-left font-normal">{ja ?
            '仲間の情報を使わない比較基準' : 'Baselines without teammate histories'}</th>
        </tr>
        {rules.map(([name, value]) => (
          <tr key={name} className="border-b border-[#e8e2d6]">
            <th scope="row" colSpan={2} className="py-2 text-left font-medium">{name}</th>
            <td>{fixed(value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function VicensTransfer({ lang }: { lang: Language }) {
  const ja = lang === 'ja';
  return (
    <section id="vicens-transfer" lang={lang} aria-labelledby="vicens-title"
      className="mt-10 scroll-mt-6 border-t border-[#e8e2d6] pt-9">
      <p className="text-sm font-bold tracking-wide text-[#a03b26]">
        Vicens et al. (2018) · {ja ? '24組 · 144人' : '24 teams · 144 people'}
      </p>
      <h2 id="vicens-title" className="mt-3 text-3xl font-extrabold leading-tight md:text-4xl">
        {ja ? '別の実験でも、仲間の履歴は役立つ？' : 'Does the same information help in another experiment?'}
      </h2>
      <p className="mt-4 leading-relaxed">
        {ja ? '開発用の12組とは別の実験で、各人が6回目に出す金額（0・2・4）を予測しました。全員の初期資金と本人の5回分の履歴を常に示し、仲間5人の履歴を加えたときに誤差がどう変わるか調べました。'
          : 'We used a different experiment from the 12 development teams. To predict each player’s sixth contribution (0, 2 or 4), both models saw everyone’s starting funds and the player’s first five choices. We then added the five teammates’ histories.'}
      </p>
      <p className="mt-4 font-semibold leading-relaxed">
        {ja ? '全24組では、仲間の履歴を加えたQwen3の誤差が最小でした。Managerの変化は小さく、初期資金の記録がそろう21組に絞ると、差の向きが逆転しました。どちらの95%区間もゼロを含みます。'
          : 'Qwen3 with teammate histories had the lowest error across all 24 teams. The small change for Manager reversed direction in the 21 teams with complete starting funds. Both intervals for the change in Manager’s error include zero.'}
      </p>
      <figure className="mt-6 rounded-3xl border border-[#e5dfd4] bg-white p-4 sm:p-6">
        <figcaption>
          <h3 className="text-lg font-bold">{ja ? 'Managerの予測誤差の変化' : 'Change in Manager’s prediction error'}</h3>
          <p className="mt-2 text-sm leading-relaxed text-[#5a554b]">
            {ja ? '仲間も含む場合のBrierスコアから、本人のみの場合を引きました。点は平均差、線は95%区間です。マイナスなら誤差が減っています。'
              : 'We subtract the own-only Brier score from the score with peers. Each dot shows the mean difference and each line its 95% interval. Negative values mean less error.'}
          </p>
        </figcaption>
        <div aria-hidden="true" className="mt-5 flex justify-between text-xs font-semibold text-[#62584a]">
          <span>{ja ? '← 誤差が減る' : '← Less error'}</span>
          <span>{ja ? '誤差が増える →' : 'More error →'}</span>
        </div>
        <ul className="mt-2 tabular-nums">
          {slices.map(key => {
            const { groups, manager } = data[key];
            const [lo, hi] = manager.ci95;
            return (
              <li key={key} className="border-t border-[#efeee9] py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-sm">
                  <span>{label(key, lang)} · {ja ? `${groups}組` : `${groups} teams`}</span>
                  <span className="ml-auto whitespace-nowrap">
                    <strong>{fixed(manager.delta)}</strong>
                    <span className="text-xs text-[#62584a]"> [{fixed(lo)}, {fixed(hi)}]</span>
                  </span>
                </div>
                <div aria-hidden="true" className="relative mx-1 mt-2 h-4 rounded-sm bg-[#f6f5f1]">
                  <span className="absolute inset-y-0 left-1/2 border-l border-[#706a61]" />
                  <span className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-[#306c61]"
                    style={{ left: position(lo), right: position(-hi) }} />
                  <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-[#173f39]"
                    style={{ left: position(manager.delta) }} />
                </div>
              </li>
            );
          })}
        </ul>
        <div aria-hidden="true" className="flex justify-between text-xs tabular-nums text-[#62584a]">
          <span>−{limit.toFixed(2)}</span><span>0</span><span>+{limit.toFixed(2)}</span>
        </div>
      </figure>
      <p className="mt-4 text-sm leading-relaxed text-[#5a554b]">
        {ja ? '主比較は全24組です。同額の12組は全員40、残りの12組は20〜60で開始しました。同額のうち3組は初期資金の空欄を40で補いました。「全員の初期資金記録あり」はこの3組を除く再集計です。各行は同じ標本の内訳で、人数を足し合わせることはできません。'
          : 'The primary comparison covers all 24 teams. Everyone started with 40 in 12 teams. Starting funds varied from 20 to 60 in the other 12. We filled missing starting amounts with 40 in three equal-funds teams. The two subsets with recorded starting funds exclude those three teams. These rows overlap.'}
      </p>
      <Scores group="all" lang={lang} />
      <details className="mt-5 border-b border-[#e8e2d6] pb-4">
        <summary className="cursor-pointer font-semibold">
          {ja ? '初期資金の額と記録状況別のスコアを見る' : 'Scores by starting funds and record availability'}
        </summary>
        {slices.slice(1).map(key => <Scores key={key} group={key} lang={lang} />)}
      </details>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#5a554b]">
        <p>{ja ? 'Brierスコアは3択の確率と実際の結果の差をそれぞれ二乗し、足した値です。0〜2の範囲で小さいほど正確です。モデルは金額と記号の対応を6通りに変え、金額ごとの確率を平均しました。遷移規則は開発用の12組の最初の5回だけで固定しました。'
          : 'The Brier score sums the squared errors of all three probabilities. It ranges from 0 to 2, with lower scores indicating better predictions. We averaged probabilities over six symbol mappings. We fixed the transition rule using only rounds 1–5 of the 12 development teams.'}</p>
        <p>{ja ? '同じ組での2条件の差を使い、組単位で2万回復元抽出しました。区間がゼロをまたぐ場合は、変化の方向を判断できません。これは公開データの再分析で、他の集団への一般化や介入の効果は確かめていません。'
          : 'We resampled whole teams 20,000 times, pairing both conditions within each team. Intervals spanning zero leave the direction uncertain. This reanalysis of public data cannot establish effects in other groups or the impact of an intervention.'}</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold text-[#a03b26] underline underline-offset-4">
        <a href={data.paper}>Vicens et al. (2018) ↗</a>
        <a href={data.source}>{ja ? '実験データ（Zenodo）' : 'Data on Zenodo'} ↗</a>
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">{data.license} ↗</a>
        <a href="/research/vicens-transfer.json">{ja ? '再集計結果（JSON）' : 'Reanalysis (JSON)'}</a>
      </div>
    </section>
  );
}
