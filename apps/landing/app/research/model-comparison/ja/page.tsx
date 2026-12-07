import ModelComparisonBody from '../ModelComparisonBody';

export const metadata = {
  title: 'モデル比較ベンチマーク | Anicca リサーチ',
  description: '同じ課題・同じプロンプトでモデルを比べるベンチマーク。データが揃い次第、結果・方法・注意点をここに公開します。',
  alternates: { canonical: 'https://aniccaai.com/research/model-comparison/ja' },
};

export default function Page() {
  return <ModelComparisonBody lang="ja" />;
}
