import ModelComparisonBody from '../ModelComparisonBody';

export const metadata = {
  title: 'モデル比較ベンチマーク | Anicca リサーチ',
  description: '世界価値観調査を使った公開論文の図から、7モデルの回答分布と日本・韓国・米国の調査結果の一致度を国別に比較します。',
  alternates: { canonical: 'https://aniccaai.com/research/model-comparison/ja' },
};

const jsonLd = "{\"@context\": \"https://schema.org\", \"@type\": \"WebPage\", \"name\": \"モデル比較ベンチマーク\", \"description\": \"世界価値観調査を使った公開論文の図から、7モデルの回答分布と日本・韓国・米国の調査結果の一致度を国別に比較します。\", \"url\": \"https://aniccaai.com/research/model-comparison/ja\", \"inLanguage\": \"ja\", \"isPartOf\": {\"@type\": \"WebSite\", \"name\": \"Anicca\", \"url\": \"https://aniccaai.com\"}, \"publisher\": {\"@type\": \"Organization\", \"name\": \"Anicca\", \"url\": \"https://aniccaai.com\"}}";

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <ModelComparisonBody lang="ja" />
    </>
  );
}
