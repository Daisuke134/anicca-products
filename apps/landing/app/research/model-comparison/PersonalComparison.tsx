import third from '../../../public/research/psych101-third.json';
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
  const methods = {
    manager: labels.candidate,
    base: labels.reference,
    manager_routed: ja ? 'Manager＋遷移規則' : 'Manager + fallback',
    base_routed: ja ? 'Qwen＋遷移規則' : 'Qwen + fallback',
    transition: labels.transition,
    repeat: labels.repeat,
    mode: labels.mode,
  };
  const rows = (Object.keys(methods) as (keyof typeof methods)[])
    .sort((a, b) => third.all[b] - third.all[a]);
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

      <h3 className="mt-9 text-2xl font-bold">
        {ja ? '第3標本でも同じ結果になる？' : 'Do the results hold in Sample 3?'}
      </h3>
      <p className="mt-4 font-semibold leading-relaxed">{ja ?
        '第2標本ではManagerが16件多く正解し、第3標本ではQwenが7件多く正解しました。' :
        'Manager got 16 more predictions right in Sample 2. Qwen got 7 more right in Sample 3.'}</p>
      <p className="mt-3 leading-relaxed">{ja ?
        '同じ方法で別の500件を調べました。内訳はBahrami（2020年）が109件、Wulff（2018年）が391件。右列はこの中から各研究の先頭50件を取った比較です。' :
        'We repeated the test on 500 other records, 109 from Bahrami (2020) and 391 from Wulff (2018). The right column uses the first 50 records from each study within this sample.'}</p>
      <p className="mt-3 text-sm leading-relaxed text-[#5a554b]">{ja ?
        `記号の割り当てを逆にすると、Managerは${third.all.manager_changed}件、Qwenは${third.all.base_changed}件で予測が変わりました。「＋遷移規則」ではこの場合だけモデルの代わりに遷移規則で予測します。` :
        `Reversing the symbols changed ${third.all.manager_changed} Manager predictions and ${third.all.base_changed} Qwen predictions. The fallback uses the transition rule only when the two predictions disagree.`}</p>
      <div className="mt-5 rounded-3xl border border-[#e5dfd4] bg-white p-4 md:p-6">
        <table id="personal-third" className="w-full table-fixed text-right text-sm tabular-nums">
          <caption className="pb-3 text-left text-base font-bold">
            {ja ? '正解数と正答率' : 'Correct predictions and accuracy'}
          </caption>
          <thead className="text-[#62584a]">
            <tr>
              <th scope="col" className="w-[46%] py-2 text-left">{ja ? '予測方法' : 'Method'}</th>
              <th scope="col">{ja ? '全500件' : 'All 500'}</th>
              <th scope="col">{ja ? '各50件' : '50 each'}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(key => (
              <tr key={key} className="border-t border-[#efeee9]">
                <th scope="row" className="py-2.5 text-left font-medium">{methods[key]}</th>
                {([third.all, third.balanced]).map(group => (
                  <td key={group.n} className="py-2 pl-2">
                    <strong className="block">{(100 * group[key] / group.n).toFixed(1)}%</strong>
                    <span className="text-xs text-[#62584a]">{group[key]}/{group.n}</span>
                    <span aria-hidden="true" className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[#efeee9]">
                      <span className="block h-full rounded-full bg-[#306c61]" style={{width: (100 * group[key] / group.n) + '%'}} />
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 leading-relaxed">{ja ?
        '全500件では、遷移規則に切り替えるとManagerは29件、Qwenは9件正解が増えました。最も多く当てたのは、本人が最もよく選んだ答えを繰り返す方法でした。' :
        'Across all 500 records, the fallback added 29 correct predictions for Manager and 9 for Qwen. Simply repeating each person’s most frequent choice got the most right.'}</p>
      <p className="mt-3 text-sm leading-relaxed text-[#5a554b]">{ja ?
        `候補外の${third.all.outside}件も不正解に含めました。研究は2つだけで、別の研究での優劣や介入の効果は判断できません。` :
        `All ${third.all.outside} choices outside the candidates count as misses. Two studies cannot establish which method does better elsewhere or how an intervention affects people.`}</p>
      <p className="mt-4 flex flex-wrap gap-4 text-sm font-bold text-[#a03b26]">
        <a className="underline" href={third.source}>Psych-101 ↗</a>
        <a className="underline" href="/research/psych101-third.json">{ja ? '第3標本の集計値' : 'Sample 3 results'} (JSON)</a>
      </p>
    </section>
  );
}
