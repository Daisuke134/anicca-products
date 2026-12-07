import ModelComparisonBody from './ModelComparisonBody';

export const metadata = {
  title: 'Model comparison benchmark | Anicca Research',
  description: 'Benchmark comparing models on the same tasks and prompts. Results, method and caveats publish here when the data is in.',
  alternates: { canonical: 'https://aniccaai.com/research/model-comparison' },
};

export default function Page() {
  return <ModelComparisonBody lang="en" />;
}
