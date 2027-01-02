import VicensTransfer from './VicensTransfer';
import GroupComparison from './GroupComparison';
import PersonalComparison from './PersonalComparison';
import Link from 'next/link';
import OpinionComparison from './OpinionComparison';
import EmailComparison from './EmailComparison';

export default function ModelComparisonBody({ lang }: { lang: 'en' | 'ja' }) {
  const ja = lang === 'ja';
  return (
    <main lang={lang} className="min-h-screen bg-[#fffdf8] text-[#1d1b18]">
      <header className="flex items-center justify-between border-b border-[#e8e2d6] px-6 py-4 md:px-10">
        <Link href="/research" className="text-sm font-bold">{ja ? '← リサーチ' : '← Research'}</Link>
        <Link href={ja ? '/research/model-comparison' : '/research/model-comparison/ja'} className="text-sm font-bold text-[#a03b26]">
          {ja ? 'EN' : '日本語'}
        </Link>
      </header>
      <article className="mx-auto max-w-3xl px-5 py-10 md:px-6 md:py-14">
        <p className="text-sm font-bold tracking-wide text-[#a03b26]">ManagerBench</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight md:text-5xl">
          {ja ? '行動モデルの比較' : 'Comparing behavior models'}
        </h1>
        <nav aria-label={ja ? '比較を選ぶ' : 'Choose a comparison'} className="mt-5 flex flex-wrap gap-3 text-sm font-semibold">
          <a className="rounded-full border border-[#cec6ba] px-4 py-3 hover:bg-white" href="#personal">
            {ja ? '次の選択を予測する ↓' : 'Predicting the next choice ↓'}
          </a>
          <a className="rounded-full border border-[#cec6ba] px-4 py-3 hover:bg-white" href="#group-history">
            {ja ? '仲間の行動から予測する ↓' : 'Learning from teammates ↓'}
          </a>
          <a className="rounded-full border border-[#cec6ba] px-4 py-3 hover:bg-white" href="#vicens-transfer">
            {ja ? '別の24組で確かめる ↓' : 'Testing 24 new teams ↓'}
          </a>
          <a className="rounded-full border border-[#cec6ba] px-4 py-3 hover:bg-white" href="#email">
            {ja ? '介入先を選ぶ ↓' : 'Choosing recipients ↓'}
          </a>
          <a className="rounded-full border border-[#cec6ba] px-4 py-3 hover:bg-white" href="#opinion">
            {ja ? '世論を再現する ↓' : 'Simulating public opinion ↓'}
          </a>
        </nav>
        <PersonalComparison lang={lang} />
        <GroupComparison lang={lang} />
        <VicensTransfer lang={lang} />
        <EmailComparison lang={lang} />
        <OpinionComparison lang={lang} />
        <section className="mt-10"><img src="/assets/buddhism/hard-day-practice.svg" alt={ja ? 'つらい日のための、静かな1分間の仏教的実践' : 'A quiet one-minute Buddhist practice for a hard day'} width={640} height={360} /><h2 className="text-2xl font-extrabold">{ja ? 'アニッチャ — つらい日のための仏教アプリ' : 'Anicca — Buddhist app for hard days'}</h2><p className="mt-3 leading-relaxed">{ja ? <>つらい日は dukkha（苦）です。anicca（無常）で掴み続けられないものへの upādāna（執着）が苦しみを生みます。「諸行は無常である」（ダンマパダ277）。お金を払う前に、まず無料で：<a href="/sit/?lang=ja&ct=research_model_comparison_ja">1分間、無料で座る</a>。有料バンドルを含む全製品は <a href="/products/">/products/</a> にあります。</> : <>Hard days are dukkha: clinging (upādāna) to what is anicca, impermanent, and cannot be held. &ldquo;All conditioned things are impermanent&rdquo; (Dhammapada 277). Start free, before paying anything: <a href="/sit/?lang=en&ct=research_model_comparison">sit for one minute, free</a>. Everything we make, including the paid bundle, is at <a href="/products/">/products/</a>.</>}</p></section>
      </article>
    </main>
  );
}
