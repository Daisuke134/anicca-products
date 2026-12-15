'use client';

import { useState } from 'react';
import data from '../../../public/research/model-comparison.json';

const percent = (fraction: number) => (100 * fraction).toFixed(1) + '%';
const points = (fraction: number) => (100 * fraction).toFixed(1).replace('-', '−');

export default function EmailComparison({ lang }: { lang: 'en' | 'ja' }) {
  const ja = lang === 'ja';
  const [quota, setQuota] = useState(data.primary);
  const { shared, nonzero, visits, interval } = data.quotas.find(row => row.k === quota)!;
  const n = data.results[0].n;
  // Matching visits receive inverse assignment probability 1 / 0.5.
  const rates = visits.map(count => 2 * count / n);
  const difference = points(rates[0] - rates[1]);
  const range = interval.map(points).join(ja ? '〜' : ' to ');

  return (
    <section id="email" className="mt-10 scroll-mt-6 border-t border-[#e8e2d6] pt-9">
      <p className="text-sm font-bold tracking-wide text-[#a03b26]">Hillstrom · 2008　/　{ja ? '介入の選択' : 'Intervention selection'}</p>
      <h2 className="mt-3 text-3xl font-extrabold leading-tight md:text-4xl">{data.title[lang]}</h2>
      <p className="mt-4 leading-relaxed">{data.question[lang]}</p>
      <fieldset className="mt-6">
        <legend className="text-sm font-semibold">{ja ? '128件のうち、何件に送る？' : 'How many of the 128 receive an email?'}</legend>
        <div className="mt-3 flex gap-2">
          {data.quotas.map(({ k }) => (
            <button key={k} type="button" aria-pressed={k === quota} onClick={() => setQuota(k)}
              className={`min-h-12 flex-1 rounded-xl border font-bold transition-colors motion-reduce:transition-none ${k === quota ? 'border-[#173f39] bg-[#173f39] text-white' : 'border-[#d5cec1] bg-white text-[#38362f]'}`}>
              {ja ? k + '件' : k}
            </button>
          ))}
        </div>
      </fieldset>
      <div aria-live="polite" aria-atomic="true" className="mt-5 rounded-3xl border border-[#e5dfd4] bg-white p-5 md:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-bold">{ja ? '128件全体の推定訪問率' : 'Estimated visit rate across all 128'}</h3>
          <span className="text-xs text-[#62584a]">{quota === data.primary ? (ja ? '主比較' : 'Primary') : (ja ? '補足分析' : 'Exploratory')}</span>
        </div>
        <ul>
          {data.results.map((r, i) => (
            <li key={r.model} className="mt-5">
              <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                <span>{r.model === 'Random' ? (ja ? '無作為の一例' : 'One random draw') : r.model}</span>
                <strong className="text-base tabular-nums">{percent(rates[i])}</strong>
              </div>
              <div aria-hidden="true" className="h-3 overflow-hidden rounded-full bg-[#efeee9]">
                <div className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300 ${i === 0 ? 'bg-[#b8492d]' : i === 1 ? 'bg-[#237466]' : 'bg-[#77746d]'}`}
                  style={{ width: percent(rates[i] / 0.25) }} />
              </div>
            </li>
          ))}
        </ul>
        <div aria-hidden="true" className="mt-2 flex justify-between text-xs text-[#62584a]"><span>0%</span><span>25%</span></div>
        <div className="mt-5 border-t border-[#e5dfd4] pt-4">
          <p className="font-bold">Manager − Qwen　{difference}{ja ? 'ポイント' : ' pp'}</p>
          <p className="mt-1 text-sm">{ja ? `95%区間　${range}ポイント` : `95% interval　${range} pp`}</p>
          <p className="mt-3 text-sm leading-relaxed">
            {ja ? `両モデルが同じ送信先を選んだのは${quota}件中${shared}件。訪問率の差に寄与したのは${nonzero}件です。` :
              `The models chose ${shared} of the same ${quota} recipients. Only ${nonzero} ${nonzero === 1 ? 'record contributed' : 'records contributed'} to the estimated difference.`}
          </p>
        </div>
      </div>
      <p className="mt-5 leading-relaxed">{ja ?
        '主比較の64件では、Qwenの推定値が高くなりました。差の区間にはゼロが含まれるため、優劣は確定できません。32件と96件は補足分析です。' :
        'Qwen had the higher estimate at the primary limit of 64. The interval includes zero, so the comparison is inconclusive. The 32 and 96 limits are exploratory.'}</p>
      <p className="mt-3 text-sm leading-relaxed text-[#5a554b]">{data.caveats[lang][0]}</p>
      <details className="mt-6 border-y border-[#e8e2d6] py-4">
        <summary className="cursor-pointer font-semibold">{ja ? '計算方法と、選択肢の順による違い' : 'Method and sensitivity to answer order'}</summary>
        <div className="mt-4 space-y-4 text-sm leading-relaxed">
          <p>{data.method[lang]}</p>
          <p>{data.metric[lang]}</p>
          <p>{ja ? 'T-learnerは送信時と見送り時の訪問確率を別々に学習し、その差で順位を決めます。無作為は抽選1回の例です。区間は各方針の判断を固定し、同じ行を両モデルで対にして1万回再抽出しました。' :
            'The T-learner ranks records by the difference between two visit predictions, one with email and one without. The random baseline uses one draw. We held decisions fixed and resampled the same records for both models 10,000 times.'}</p>
          <p>{ja ? '送信枠を設けない別の検査では、YとNの意味を入れ替えた2問の送信確率を平均し、50%を超えると送るとしました。Yを先に示す組とNを先に示す組で判断が変わった件数は次の通りです。' :
            'In a separate test without a limit, we reversed the meanings of Y and N and averaged the two send probabilities. We selected recipients above 50%. These counts show how often the decision changed between pairs starting with Y and pairs starting with N.'}</p>
          {data.format.map((r,i) => <p key={data.results[i].model} className="font-semibold">{data.results[i].model}　{r.changes} / {n} ({percent(r.changes/n)})</p>)}
          <p>{ja ? 'Qwenはどちらの組でも全員を選びました。判断が変わらなくても、適切な送り先を選べているとは限りません。' :
            'Qwen selected everyone in both pairs. A consistent decision alone says little about how well the model picks recipients.'}</p>
          <p className="flex flex-wrap gap-4 font-bold text-[#a03b26]">
            <a href={data.source_url} className="underline">{ja ? 'データの出典' : 'Data source'} ↗</a>
            <a href="/research/model-comparison.json" className="underline">{ja ? '集計値' : 'Aggregate results'} (JSON)</a>
          </p>
        </div>
      </details>
    </section>
  );
}
