import ModelComparisonBody from '../ModelComparisonBody';

export const metadata = {
  title: 'モデル比較ベンチマーク | Anicca リサーチ',
  description: 'Hillstromのメール送信実験で介入先の選び方を比較し、世界価値観調査では7モデルの回答を日本・韓国・米国の世論と照合します。',
  alternates: { canonical: 'https://aniccaai.com/research/model-comparison/ja' },
};

const jsonLd = "{\"@context\": \"https://schema.org\", \"@type\": \"WebPage\", \"name\": \"モデル比較ベンチマーク\", \"description\": \"Hillstromのメール送信実験で介入先の選び方を比較し、世界価値観調査では7モデルの回答を日本・韓国・米国の世論と照合します。\", \"url\": \"https://aniccaai.com/research/model-comparison/ja\", \"inLanguage\": \"ja\", \"isPartOf\": {\"@type\": \"WebSite\", \"name\": \"Anicca\", \"url\": \"https://aniccaai.com\"}, \"publisher\": {\"@type\": \"Organization\", \"name\": \"Anicca\", \"url\": \"https://aniccaai.com\"}}";

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <ModelComparisonBody lang="ja" />
    </>
  );
}
