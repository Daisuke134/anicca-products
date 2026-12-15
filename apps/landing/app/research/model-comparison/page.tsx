import ModelComparisonBody from './ModelComparisonBody';

export const metadata = {
  title: 'Model comparison benchmark | Anicca Research',
  description: 'Compare seven models with survey responses in Japan, South Korea and the United States using published World Values Survey analysis.',
  alternates: { canonical: 'https://aniccaai.com/research/model-comparison' },
};

const jsonLd = "{\"@context\": \"https://schema.org\", \"@type\": \"WebPage\", \"name\": \"Model comparison benchmark\", \"description\": \"Compare seven models with survey responses in Japan, South Korea and the United States using published World Values Survey analysis.\", \"url\": \"https://aniccaai.com/research/model-comparison\", \"inLanguage\": \"en\", \"isPartOf\": {\"@type\": \"WebSite\", \"name\": \"Anicca\", \"url\": \"https://aniccaai.com\"}, \"publisher\": {\"@type\": \"Organization\", \"name\": \"Anicca\", \"url\": \"https://aniccaai.com\"}}";

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <ModelComparisonBody lang="en" />
    </>
  );
}
