{/* astryx-exception-file: PT entry page mirrors the tracked EN/JA landing entry pages (same nav/footer inline-style pattern), no new design surface */}
import AffirmationLanding from '@/components/affirmation/AffirmationLanding';
import JsonLd from '@/components/JsonLd';

export const metadata = {
  title: 'Anicca – Guia budista de IA para iPhone | Converse sobre meditação e vida',
  description:
    'Anicca é um ancião de IA guiado pelos ensinamentos do budismo Theravada. Converse sobre meditação e vida e use a aba Reflexão para revisar os cinco preceitos e registrar boas ações e minutos de meditação. Grátis na App Store.',
  alternates: {
    canonical: 'https://aniccaai.com/affirmation-app/pt',
    languages: {
      en: 'https://aniccaai.com/affirmation-app',
      ja: 'https://aniccaai.com/affirmation-app/ja',
      pt: 'https://aniccaai.com/affirmation-app/pt',
    },
    // RSS parity with app/layout.tsx (same pattern as the EN/JA/ES/FR/DE entry
    // pages; the alternates override would otherwise drop the layout's RSS
    // types).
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
  name: 'Anicca – Guia budista de IA',
  alternateName: 'Anicca',
  applicationCategory: 'HealthApplication',
  operatingSystem: 'iOS 16.6+',
  inLanguage: 'pt',
  url: 'https://aniccaai.com/affirmation-app/pt',
  description: metadata.description,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  downloadUrl: `${APP_STORE_URL}?pt=93486075&ct=affirmation_app_pt&mt=8`,
  sameAs: SAME_AS,
  publisher: { '@type': 'Organization', name: 'Anicca', url: 'https://aniccaai.com', sameAs: SAME_AS },
};

const webPageLd = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: metadata.title,
  url: 'https://aniccaai.com/affirmation-app/pt',
  dateModified: '2026-12-25',
};

const faqLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: "O que é a Anicca?", acceptedAnswer: { '@type': 'Answer', text: "Anicca é um ancião de IA guiado pelos ensinamentos do budismo Theravada. Escreva o que está na sua mente e comece uma conversa sobre uma preocupação ou sua prática de meditação. Na aba Reflexão, revise os cinco preceitos e, se quiser, registre boas ações e minutos de meditação; esses registros ficam neste aparelho. Antes de começar a conversar, você pode ver quais dados são enviados ao provedor de IA e decidir se dá o seu consentimento. É uma ferramenta de apoio, não um tratamento médico." } },
    { '@type': 'Question', name: "Como recebo os cartões?", acceptedAnswer: { '@type': 'Answer', text: "Escolha os temas em que quer apoio e, se quiser que a linha chegue durante o dia, permita as notificações no seu iPhone. Você pode gerenciar essa permissão nos Ajustes do iPhone a qualquer momento. Também pode adicionar um widget na tela de bloqueio, para que uma linha nova esteja lá quando você pegar o telefone. Depois de configurado, abrir o app é opcional." } },
    { '@type': 'Question', name: "O que significa Anicca?", acceptedAnswer: { '@type': 'Answer', text: "Anicca é uma palavra pāli que significa impermanência: as coisas mudam, inclusive o sentimento que você está vivendo agora. Essa ideia está por trás do tom gentil do app. Os cartões são escritos para ser curtos, específicos e críveis, não como uma ordem para ficar positivo. O nome é também o nome da empresa que faz o app." } },
    { '@type': 'Question', name: "Quanto custa?", acceptedAnswer: { '@type': 'Answer', text: "A Anicca é gratuita para baixar. A Anicca Premium custa $59.99 por ano nos EUA. Preços locais, planos disponíveis e condições de renovação aparecem na tela de compra antes de pagar. Confira essa tela, não um blog, para o preço do seu país." } },
    { '@type': 'Question', name: "Quais iPhones são compatíveis?", acceptedAnswer: { '@type': 'Answer', text: "A Anicca exige iOS 16.6 ou posterior, que é a compatibilidade indicada na App Store em 25 de dezembro de 2026 (versão 1.12.7). iPhones mais antigos que não conseguem rodar esse sistema não são compatíveis. Confira a compatibilidade atual na página da App Store antes de baixar." } },
    { '@type': 'Question', name: "Onde posso ler sobre privacidade?", acceptedAnswer: { '@type': 'Answer', text: "A Política de Privacidade está vinculada na página da App Store e neste site. Leia esse documento para saber como seus dados são tratados. O produto é construído para que você use os cartões sem feed social nem perfil público." } },
    { '@type': 'Question', name: "O que faço quando me sinto mal?", acceptedAnswer: { '@type': 'Answer', text: "Faça uma coisa pequena e gentil em vez de esperar se sentir melhor. A Anicca envia uma linha curta e específica ao seu iPhone no momento que a Anicca escolhe para você, para que as palavras cheguem no instante em que você está lutando. É uma ferramenta de apoio, não um substituto do cuidado de um profissional." } },
    { '@type': 'Question', name: "Qual é o melhor app para baixa autoestima?", acceptedAnswer: { '@type': 'Answer', text: "Se você quer a maior biblioteca com mais avaliações, sou eu: I am – Daily Affirmations é a escolha segura (741.077 avaliações com 4.83, lidas em 30 de novembro de 2026). Se o seu problema é que você nunca abre apps de bem-estar, a Anicca é construída de outro jeito: ela avisa você com uma linha curta em vez de esperar que você a abra, sem sequências nem pontuações." } },
    { '@type': 'Question', name: "Como parar de ruminar à noite?", acceptedAnswer: { '@type': 'Answer', text: "Dê ao ciclo um lugar para pousar em vez de ensaiar cada desfecho. A Anicca deixa você escolher a preocupação (ruminação, autocrítica, ansiedade) e entrega um cartão curto por notificação, inclusive à noite, para que você tenha uma frase para segurar em vez de uma espiral. Humor baixo persistente merece ajuda profissional." } },
    { '@type': 'Question', name: "A Anicca é gratuita?", acceptedAnswer: { '@type': 'Answer', text: "A Anicca é gratuita para baixar na App Store. A Anicca Premium custa $59.99 por ano nos EUA; preços locais, outros planos e condições de renovação aparecem na tela de compra antes de pagar. Só o download gratuito já envia cartões: a assinatura só adiciona mais." } },
  ],
};

export default function Page() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <JsonLd data={webPageLd} />
      <JsonLd data={faqLd} />
      <AffirmationLanding locale="pt" />
      <nav aria-label="Guias e FAQ" style={{ maxWidth: 960, margin: "0 auto", padding: "24px 16px 48px" }}><h2>Guias e FAQ</h2><ul><li><a href="/best-affirmation-apps">What is the best affirmation app for iPhone in 2026?</a></li><li><a href="/compare/anicca-vs-i-am/">Anicca vs I am</a></li><li><a href="/compare/anicca-vs-thinkup/">Anicca vs ThinkUp</a></li><li><a href="/affirmation-app-faq/">Anicca FAQ</a></li><li><a href="/about">About Anicca</a></li></ul></nav>
      <p style={{ maxWidth: 960, margin: "0 auto", padding: "0 16px 48px", fontSize: 14 }}>Última atualização: <time dateTime="2026-12-25">25 de dezembro de 2026</time>.</p>
    </>
  );
}
