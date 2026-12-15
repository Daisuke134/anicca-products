import ModelComparisonBody from '../ModelComparisonBody';

export const metadata = {
  title: 'モデル比較ベンチマーク | Anicca リサーチ',
  description: 'Psych-101の2標本で各500人の次の選択を予測し、開発用の12組とVicensらの別の24組で仲間の履歴が予測に役立つか検証します。Hillstromでメールの送信先を比較します。世界価値観調査では7モデルの回答を日本・韓国・米国の世論と照合します。',
  alternates: { canonical: 'https://aniccaai.com/research/model-comparison/ja' },
};

const jsonLd = "{\"@context\": \"https://schema.org\", \"@type\": \"WebPage\", \"name\": \"モデル比較ベンチマーク\", \"description\": \"Psych-101の2標本で各500人の次の選択を予測し、開発用の12組とVicensらの別の24組で仲間の履歴が予測に役立つか検証します。Hillstromでメールの送信先を比較します。世界価値観調査では7モデルの回答を日本・韓国・米国の世論と照合します。\", \"url\": \"https://aniccaai.com/research/model-comparison/ja\", \"inLanguage\": \"ja\", \"isPartOf\": {\"@type\": \"WebSite\", \"name\": \"Anicca\", \"url\": \"https://aniccaai.com\"}, \"publisher\": {\"@type\": \"Organization\", \"name\": \"Anicca\", \"url\": \"https://aniccaai.com\"}}";

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <ModelComparisonBody lang="ja" />
    </>
  );
}
