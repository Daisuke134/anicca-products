import study from './wvs.json';

export default function OpinionComparison({ lang }: { lang: 'en' | 'ja' }) {
  const ja = lang === 'ja';
  return (
    <section lang={lang} id="opinion" className="mt-14 scroll-mt-6 border-t border-[#e8e2d6] pt-10">
      <p className="mb-4 text-sm font-bold tracking-wide text-[#a03b26]">
        {ja ? '世界価値観調査 第7波 · 7モデル' : 'World Values Survey · Wave 7 · 7 models'}
      </p>
      <h2 className="text-4xl font-extrabold leading-tight md:text-5xl">
        {ja ? '各国の世論に近い回答をしたのは？' : 'Which models came closest to public opinion?'}
      </h2>
      <p className="mt-6 leading-relaxed">
        {ja ? '英語で国を指定せずに得た同じ予測を、日本・韓国・米国の調査回答と比較しました。回答分布の一致度は1に近いほど高くなります。' : 'Researchers compared the same predictions, made in English without naming a country, with survey responses in Japan, South Korea and the US. A score closer to 1 means a closer match between response distributions.'}
      </p>
      <p className="mt-4 text-sm leading-relaxed text-[#5a554b]">
        {ja ? '公開論文の図から集計。原典は ' : 'Scores extracted from a published figure in '}
        <a className="font-bold underline underline-offset-4" href={study.source}>Liu et al., AAAI 2026 ↗</a>
        {ja ? '。国ごとの有効設問数と順位差の統計的有意性は不明です。Manager v2は国別未採点です。総合順位は付けません。' : '. Eligible question counts by country and the significance of rank differences are unknown. Manager v2 has no country scores yet. We give no overall ranking.'}
      </p>
      <a className="mt-5 inline-block font-bold text-[#a03b26] underline underline-offset-4" href={ja ? '/managerbench/ja' : '/managerbench'}>
        {ja ? 'ManagerBenchの評価方法と全結果を読む' : 'Explore ManagerBench methods and results'} →
      </a>
      <nav className="mt-10 flex flex-wrap gap-3" aria-label={ja ? '国別の比較' : 'Compare by country'}>
        {study.countries.map(c => <a key={c.id} href={'#' + c.id} className="rounded-full border border-[#ccc4b9] px-4 py-2 text-sm font-bold hover:bg-white">{c[lang]} ↓</a>)}
      </nav>
      {study.countries.map(c => (
        <table id={c.id} key={c.id} className="mt-10 w-full scroll-mt-8 text-left text-sm tabular-nums md:text-base">
          <caption className="pb-4 text-left text-2xl font-extrabold">{c[lang]}</caption>
          <thead className="text-xs text-[#5a554b]">
            <tr>
              <th scope="col" className="w-12 pb-3">{ja ? '順位' : 'Rank'}</th>
              <th scope="col" className="pb-3">{ja ? 'モデル' : 'Model'}</th>
              <th scope="col" className="pb-3 text-right">{ja ? '一致度' : 'Similarity'}</th>
            </tr>
          </thead>
          <tbody>
            {c.rows.map(row => (
              <tr key={row.name} className="border-t border-[#e8e2d6] first:text-[#a03b26]">
                <td className="py-3">{row.rank}</td>
                <th scope="row" className="py-3 pr-2 font-semibold">{row.name}</th>
                <td className="py-3 text-right">{row.v.toFixed(4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </section>
  );
}
