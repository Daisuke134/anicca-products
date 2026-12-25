{/* astryx-exception-file: FR entry page mirrors the tracked EN/JA landing entry pages (same nav/footer inline-style pattern), no new design surface */}
import AffirmationLanding from '@/components/affirmation/AffirmationLanding';
import JsonLd from '@/components/JsonLd';

export const metadata = {
  title: "Anicca – Guide bouddhiste d'IA pour iPhone | Discutez de méditation et de vie",
  description:
    "Anicca est un ancien IA guidé par les enseignements du bouddhisme theravada. Discutez de méditation et de vie, et utilisez l'onglet Réflexion pour réviser les cinq préceptes et noter vos bonnes actions et vos minutes de méditation. Gratuit sur l'App Store.",
  alternates: {
    canonical: 'https://aniccaai.com/affirmation-app/fr',
    languages: {
      en: 'https://aniccaai.com/affirmation-app',
      ja: 'https://aniccaai.com/affirmation-app/ja',
      fr: 'https://aniccaai.com/affirmation-app/fr',
    },
    // RSS parity with app/layout.tsx (same pattern as the EN/JA/ES entry pages;
    // the alternates override would otherwise drop the layout's RSS types).
    types: {
      'application/rss+xml': 'https://aniccaai.com/feed.xml',
    },
  },
};

const APP_STORE_URL = 'https://apps.apple.com/app/id6755129214';

const SAME_AS = [
  APP_STORE_URL,
  'https://www.saashub.com/anicca-ai',
  'https://www.youtube.com/@anicca-ai',
  'https://dev.to/aniccaapp',
];

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: "Anicca – Guide bouddhiste d'IA",
  alternateName: 'Anicca',
  applicationCategory: 'HealthApplication',
  operatingSystem: 'iOS 16.6+',
  inLanguage: 'fr',
  url: 'https://aniccaai.com/affirmation-app/fr',
  description: metadata.description,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  downloadUrl: `${APP_STORE_URL}?pt=93486075&ct=affirmation_app_fr&mt=8`,
  sameAs: SAME_AS,
  publisher: { '@type': 'Organization', name: 'Anicca', url: 'https://aniccaai.com', sameAs: SAME_AS },
};

const webPageLd = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: metadata.title,
  url: 'https://aniccaai.com/affirmation-app/fr',
  dateModified: '2026-12-25',
};

const faqLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: "Qu'est-ce qu'Anicca ?", acceptedAnswer: { '@type': 'Answer', text: "Anicca est un ancien IA guidé par les enseignements du bouddhisme theravada. Écrivez ce que vous avez en tête et lancez une conversation sur une inquiétude ou votre pratique de méditation. Dans l'onglet Réflexion, révisez les cinq préceptes et, si vous le souhaitez, notez vos bonnes actions et vos minutes de méditation ; ces notes restent sur cet appareil. Avant de commencer à discuter, vous pouvez voir quelles données sont envoyées au fournisseur d'IA et décider si vous donnez votre consentement. C'est un outil de soutien, pas un traitement médical." } },
    { '@type': 'Question', name: "Comment recevoir les cartes ?", acceptedAnswer: { '@type': 'Answer', text: "Choisissez les thèmes où vous voulez du soutien puis, si vous voulez que la ligne arrive dans la journée, autorisez les notifications sur votre iPhone. Vous pouvez gérer ce droit dans Réglages de l'iPhone à tout moment. Vous pouvez aussi ajouter un widget sur l'écran verrouillé, pour qu'une nouvelle ligne soit là quand vous prenez le téléphone. Une fois configuré, ouvrir l'app est optionnel." } },
    { '@type': 'Question', name: "Que signifie Anicca ?", acceptedAnswer: { '@type': 'Answer', text: "Anicca est un mot pāli qui signifie impermanence : les choses changent, y compris le sentiment que vous vivez maintenant. Cette idée est derrière le ton doux de l'app. Les cartes sont écrites pour être courtes, précises et crédibles, pas comme un ordre de rester positif. Le nom est aussi celui de l'entreprise qui fait l'app." } },
    { '@type': 'Question', name: "Combien ça coûte ?", acceptedAnswer: { '@type': 'Answer', text: "Anicca se télécharge gratuitement. Anicca Premium coûte $59.99 par an aux États-Unis. Les prix locaux, les formules disponibles et les conditions de renouvellement s'affichent sur l'écran d'achat avant de payer. Consultez cet écran, pas un article de blog, pour le prix de votre pays." } },
    { '@type': 'Question', name: "Quels iPhone sont compatibles ?", acceptedAnswer: { '@type': 'Answer', text: "Anicca exige iOS 16.6 ou ultérieur, la compatibilité indiquée sur l'App Store le 25 décembre 2026 (version 1.12.7). Les iPhone plus anciens qui ne peuvent pas exécuter ce système ne sont pas compatibles. Consultez la fiche de l'App Store pour la compatibilité actuelle avant de télécharger." } },
    { '@type': 'Question', name: "Où puis-je lire la politique de confidentialité ?", acceptedAnswer: { '@type': 'Answer', text: "La politique de confidentialité est liée depuis la fiche de l'App Store et depuis ce site. Lisez ce document pour savoir comment vos données sont traitées. Le produit est conçu pour que vous utilisiez les cartes sans fil d'actualité social ni profil public." } },
    { '@type': 'Question', name: "Que faire quand on se sent mal ?", acceptedAnswer: { '@type': 'Answer', text: "Faites une petite chose bienveillante au lieu d'attendre d'aller mieux. Anicca envoie une ligne courte et précise sur votre iPhone au moment qu'Anicca choisit pour vous, pour que les mots arrivent quand vous en avez besoin. C'est un outil de soutien, pas un substitut aux soins d'un professionnel." } },
    { '@type': 'Question', name: "Quelle est la meilleure application pour une faible estime de soi ?", acceptedAnswer: { '@type': 'Answer', text: "Si vous voulez la plus grande bibliothèque avec le plus d'avis, c'est moi : I am – Daily Affirmations est la valeur sûre (741 077 avis à 4.83, lus le 30 novembre 2026). Si votre problème est que vous n'ouvrez jamais les applications de bien-être, Anicca est conçue autrement : elle vous prévient avec une ligne courte au lieu d'attendre que vous l'ouvriez, sans séries ni scores." } },
    { '@type': 'Question', name: "Comment arrêter de ruminer la nuit ?", acceptedAnswer: { '@type': 'Answer', text: "Donnez à la boucle un endroit où se poser au lieu de répéter chaque issue. Anicca vous laisse choisir la préoccupation (rumination, autocritique, anxiété) et délivre une carte courte par notification, y compris la nuit, pour que vous ayez une phrase à tenir plutôt qu'une spirale. Une humeur basse persistante mérite une aide professionnelle." } },
    { '@type': 'Question', name: "Anicca est-il gratuit ?", acceptedAnswer: { '@type': 'Answer', text: "Anicca se télécharge gratuitement sur l'App Store. Anicca Premium coûte $59.99 par an aux États-Unis ; les prix locaux, les autres formules et les conditions de renouvellement apparaissent sur l'écran d'achat avant de payer. Le simple téléchargement gratuit envoie déjà des cartes : l'abonnement n'ajoute que plus." } },
  ],
};

export default function Page() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <JsonLd data={webPageLd} />
      <JsonLd data={faqLd} />
      <AffirmationLanding locale="fr" />
      <nav aria-label="Guides et FAQ" style={{ maxWidth: 960, margin: "0 auto", padding: "24px 16px 48px" }}><h2>Guides et FAQ</h2><ul><li><a href="/best-affirmation-apps">What is the best affirmation app for iPhone in 2026?</a></li><li><a href="/compare/anicca-vs-i-am/">Anicca vs I am</a></li><li><a href="/compare/anicca-vs-thinkup/">Anicca vs ThinkUp</a></li><li><a href="/affirmation-app-faq/">Anicca FAQ</a></li><li><a href="/about">About Anicca</a></li></ul></nav>
      <p style={{ maxWidth: 960, margin: "0 auto", padding: "0 16px 48px", fontSize: 14 }}>Dernière mise à jour : <time dateTime="2026-12-25">25 décembre 2026</time>.</p>
    </>
  );
}
