import ModelComparisonBody from './ModelComparisonBody';

export const metadata = {
  title: 'Model comparison benchmark | Anicca Research',
  description: 'Compare individual predictions across two samples of 500 in Psych-101, contributions in 12 teams and a separate 24-team study by Vicens et al., email targeting in Hillstrom and seven models on the World Values Survey in Japan, South Korea and the US.',
  alternates: { canonical: 'https://aniccaai.com/research/model-comparison' },
};

const jsonLd = "{\"@context\": \"https://schema.org\", \"@type\": \"WebPage\", \"name\": \"Model comparison benchmark\", \"description\": \"Compare individual predictions across two samples of 500 in Psych-101, contributions in 12 teams and a separate 24-team study by Vicens et al., email targeting in Hillstrom and seven models on the World Values Survey in Japan, South Korea and the US.\", \"url\": \"https://aniccaai.com/research/model-comparison\", \"inLanguage\": \"en\", \"isPartOf\": {\"@type\": \"WebSite\", \"name\": \"Anicca\", \"url\": \"https://aniccaai.com\"}, \"publisher\": {\"@type\": \"Organization\", \"name\": \"Anicca\", \"url\": \"https://aniccaai.com\"}}";

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <ModelComparisonBody lang="en" />
    </>
  );
}
