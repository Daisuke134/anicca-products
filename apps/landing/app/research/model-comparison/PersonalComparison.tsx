import data from '../../../public/research/psych101-second.json';

const rate = (count: number) => (100 * count / data.n).toFixed(1) + '%';
const points = (value: number, digits = 2) =>
  (value > 0 ? '+' : '−') + Math.abs(value * 100).toFixed(digits);

export default function PersonalComparison({ lang }: { lang: 'en' | 'ja' }) {
  const ja = lang === 'ja';
  const labels = {
    transition: ja ? '遷移規則' : 'Transition rule',
    repeat: ja ? '直前の選択を反復' : 'Repeat last choice',
    mode: ja ? '最も多い選択' : 'Most frequent choice',
    candidate: data.candidate,
    reference: data.reference,
  };
  const order = Object.keys(labels) as (keyof typeof labels)[];
  const interval = data.ci95.map(v => points(v)).join(ja ? '〜' : ' to ');
  const gap = points(data.delta, 1);
  return (
    <section id="personal" aria-labelledby="personal-title" className="mt-10 scroll-mt-6 border-t border-[#e8e2d6] pt-9">
      <p className="text-sm font-bold tracking-wide text-[#a03b26]">
        Psych-101 · {ja ? '第2標本 · 9研究系列' : 'Sample 2 · 9 study families'}
      </p>
      <h2 id="personal-title" className="mt-3 text-3xl font-extrabold leading-tight md:text-4xl">
        {ja ? 'この人は次に何を選ぶ？' : 'What will this person choose next?'}
      </h2>
      <p className="mt-4 leading-relaxed">{ja ?
        '500人の最後の選択を1人1件ずつ伏せ、直近最大24回の選択だけで予測しました。最も多く当てたのは、同じ選択のあとに何を選びがちかを数える遷移規則でした。' :
        'We hid the final choice of each of 500 people and used up to 24 previous choices to predict it. The transition rule got the most right by counting what each person usually picked after making the same choice.'}</p>

      <div className="mt-5 rounded-3xl border border-[#e5dfd4] bg-white p-5 md:p-7">
        <h3 className="font-bold">{ja ? '正解数と正答率' : 'Correct predictions and accuracy'}</h3>
        <ol>
          {order.map(id => (
            <li key={id} className="mt-5">
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 text-sm">
                <span>{labels[id]}</span>
                <span className="ml-auto whitespace-nowrap tabular-nums text-[#62584a]">
                  {data.hits[id]}/{data.n}　<strong className="text-base text-[#1d1b18]">{rate(data.hits[id])}</strong>
                </span>
              </div>
              <div aria-hidden="true" className="h-3 overflow-hidden rounded-full bg-[#efeee9]">
                <div className={`h-full rounded-full ${id === 'candidate' ? 'bg-[#b8492d]' : id === 'reference' ? 'bg-[#237466]' : 'bg-[#77746d]'}`}
                  style={{ width: rate(data.hits[id]) }} />
              </div>
            </li>
          ))}
        </ol>
        <div aria-hidden="true" className="mt-2 flex justify-between text-xs text-[#62584a]"><span>0%</span><span>50%</span><span>100%</span></div>
        <div className="mt-5 border-t border-[#e5dfd4] pt-4">
          <p className="font-bold">Manager − Qwen　{gap}{ja ? 'ポイント' : ' pp'}</p>
          <p className="mt-1 text-sm">{ja ? `95%区間　${interval}ポイント` : `95% interval　${interval} pp`}</p>
          <p className="mt-3 text-sm leading-relaxed">{ja ?
            `Managerだけが正解したのは${data.paired.candidate_only}件、Qwenだけは${data.paired.reference_only}件。区間はゼロをまたぎ、どちらが優れるかは確定できません。` :
            `Manager alone got ${data.paired.candidate_only} right and Qwen alone got ${data.paired.reference_only} right. The interval crosses zero, so the comparison is inconclusive.`}</p>
        </div>
      </div>

      <h3 className="mt-7 text-xl font-bold">{ja ? '記号を入れ替えると？' : 'What if we swap the symbols?'}</h3>
      <p className="mt-2 leading-relaxed">{ja ?
        '同じ選択を別の記号で表すと、予測が変わった件数に大きな差が出ました。' :
        'Keeping the choices and their order fixed, we reversed the symbol assignments and counted how often the predicted choice changed.'}</p>
      <dl className="mt-4 grid grid-cols-2 gap-3">
        {(['candidate', 'reference'] as const).map(id => (
          <div key={id} className="rounded-2xl border border-[#e5dfd4] bg-white p-4">
            <dt className="text-sm font-semibold">{labels[id]}</dt>
            <dd className="mt-2 tabular-nums"><strong className="text-2xl">{rate(data.changed[id])}</strong>
              <span className="block text-sm text-[#62584a]">{data.changed[id]}/{data.n} {ja ? '件で変化' : 'changed'}</span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-sm leading-relaxed text-[#5a554b]">{ja ?
        '公開データを使った探索的な比較です。学習データとの重複は不明です。介入の効果や苦しさの軽減は測っていません。' :
        'This exploratory comparison uses public data that may overlap with training data. It does not measure the effects of interventions or relief from distress.'}</p>
      <details className="mt-6 border-y border-[#e8e2d6] py-4">
        <summary className="cursor-pointer font-semibold">{ja ? '予測と採点の方法' : 'How we predicted and scored choices'}</summary>
        <div className="mt-4 space-y-4 text-sm leading-relaxed">
          <p>{ja ?
            `候補は本人の履歴に現れた選択だけです。履歴にない選択が正解だった${data.outside}件も不正解として集計しました。遷移規則は同じ選択のあとに続く記録がなければ直前の選択を繰り返します。頻度が同じなら最近の選択を優先します。` :
            `Only choices in each person's recent history were eligible. All ${data.outside} unseen answers counted as misses. The transition rule repeats the last choice if it has no recorded successor. Frequency ties favor the most recent choice.`}</p>
          <p>{ja ?
            '同じQwenにManagerの追加学習分を適用した場合と、元のままの場合を比べました。モデルに渡したのは記号列と定型文だけです。記号を初出順と逆順に割り当て、元の選択ごとに2通りの予測確率を平均し、最大の候補を選びました。同点では最初に現れた候補を採用しました。' :
            'We ran Qwen with and without the Manager adapter. Both received only symbols and a fixed instruction. We assigned symbols in order of first appearance and in reverse, mapped predictions back to the original choices and averaged the two probabilities per choice. The highest mean won, with ties going to the first choice seen.'}</p>
          <p>{ja ?
            `同じ研究系列の両モデルの結果を対にして、9系列を復元抽出する計算を2万回行いました。2系列で${data.largest_two_families}件を占めるため、区間は研究の構成に左右されます。` :
            `We resampled the nine study families with replacement 20,000 times, keeping the models paired. Two families account for ${data.largest_two_families} cases, so the interval is sensitive to the mix of studies.`}</p>
          <p className="flex flex-wrap gap-4 font-bold text-[#a03b26]">
            <a className="underline" href={data.source}>Psych-101 ↗</a>
            <a className="underline" href="/research/psych101-second.json">{ja ? '集計値' : 'Aggregate results'} (JSON)</a>
          </p>
        </div>
      </details>
    </section>
  );
}
