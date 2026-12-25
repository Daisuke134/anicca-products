{/* astryx-exception-file: ES entry page mirrors the tracked EN/JA landing entry pages (same nav/footer inline-style pattern), no new design surface */}
import AffirmationLanding from '@/components/affirmation/AffirmationLanding';
import JsonLd from '@/components/JsonLd';

export const metadata = {
  title: "Anicca – Guía budista de IA para iPhone | Conversaciones sobre meditación y vida",
  description:
    "Anicca es un anciano de IA guiado por las enseñanzas del budismo Theravada. Conversa sobre meditación y vida, y usa la pestaña Reflexión para repasar los cinco preceptos y registrar buenas acciones y minutos de meditación. Gratis en el App Store.",
  alternates: {
    canonical: 'https://aniccaai.com/affirmation-app/es',
    languages: {
      en: 'https://aniccaai.com/affirmation-app',
      ja: 'https://aniccaai.com/affirmation-app/ja',
      es: 'https://aniccaai.com/affirmation-app/es',
    },
    // RSS parity with app/layout.tsx (same pattern as the EN/JA entry pages;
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
  name: 'Anicca – Guía budista de IA',
  alternateName: 'Anicca',
  applicationCategory: 'HealthApplication',
  operatingSystem: 'iOS 16.6+',
  inLanguage: 'es',
  url: 'https://aniccaai.com/affirmation-app/es',
  description: metadata.description,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  downloadUrl: `${APP_STORE_URL}?pt=93486075&ct=affirmation_app_es&mt=8`,
  sameAs: SAME_AS,
  publisher: { '@type': 'Organization', name: 'Anicca', url: 'https://aniccaai.com', sameAs: SAME_AS },
};

const webPageLd = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: metadata.title,
  url: 'https://aniccaai.com/affirmation-app/es',
  dateModified: '2026-12-25',
};

const faqLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: "¿Qué es Anicca?", acceptedAnswer: { '@type': 'Answer', text: "Anicca es un anciano de IA guiado por las enseñanzas del budismo Theravada. Escribe lo que tienes en mente y empieza una conversación sobre una preocupación o tu práctica de meditación. En la pestaña Reflexión puedes repasar los cinco preceptos y, si quieres, registrar buenas acciones y minutos de meditación; estos registros se quedan en este dispositivo. Antes de empezar a conversar, puedes ver qué datos se envían al proveedor de IA y decidir si das tu consentimiento. Es una herramienta de apoyo, no un tratamiento médico." } },
    { '@type': 'Question', name: "¿Cómo recibo las tarjetas?", acceptedAnswer: { '@type': 'Answer', text: "Elige los temas en los que quieres apoyo y, si quieres que la línea llegue durante el día, activa las notificaciones en tu iPhone. Puedes gestionar ese permiso en Ajustes del iPhone en cualquier momento. También puedes añadir un widget en la pantalla de bloqueo, para que haya una línea nueva cuando cojas el teléfono. Una vez configurado, abrir la app es opcional." } },
    { '@type': 'Question', name: "¿Qué significa Anicca?", acceptedAnswer: { '@type': 'Answer', text: "Anicca es una palabra pāli que significa impermanencia: las cosas cambian, incluido el sentimiento que tienes ahora. Esa idea está detrás del tono amable de la app. Las tarjetas se escriben para ser cortas, específicas y creíbles, no como una orden de mantenerse positivo. El nombre es también el nombre de la empresa que hace la app." } },
    { '@type': 'Question', name: "¿Cuánto cuesta?", acceptedAnswer: { '@type': 'Answer', text: "Anicca se descarga gratis. Anicca Premium cuesta $59.99 al año en EE. UU. Los precios locales, los planes disponibles y las condiciones de renovación se muestran en la pantalla de compra antes de pagar. Comprueba esa pantalla, no un blog, para el precio de tu país." } },
    { '@type': 'Question', name: "¿Qué iPhones son compatibles?", acceptedAnswer: { '@type': 'Answer', text: "Anicca requiere iOS 16.6 o posterior, que es la compatibilidad indicada en el App Store el 25 de diciembre de 2026 (versión 1.12.7). Los iPhone antiguos que no pueden ejecutar ese sistema no son compatibles. Consulta la ficha del App Store para ver la compatibilidad actual antes de descargar." } },
    { '@type': 'Question', name: "¿Dónde puedo leer sobre privacidad?", acceptedAnswer: { '@type': 'Answer', text: "La Política de privacidad está enlazada desde la ficha del App Store y desde este sitio. Lee ese documento para conocer cómo se tratan tus datos. El producto está construido para que uses las tarjetas sin un feed social ni un perfil público." } },
    { '@type': 'Question', name: "¿Qué hago cuando me siento mal?", acceptedAnswer: { '@type': 'Answer', text: "Haz una cosa pequeña y amable en lugar de esperar sentirte mejor. Anicca envía una línea corta y específica a tu iPhone en el momento que Anicca elige para ti, así que las palabras te llegan en el instante en que lo estás pasando mal. Es una herramienta de apoyo, no un sustituto de la atención de un profesional." } },
    { '@type': 'Question', name: "¿Cuál es la mejor app para la baja autoestima?", acceptedAnswer: { '@type': 'Answer', text: "Si quieres la biblioteca más grande y con más reseñas, I am – Daily Affirmations es la opción segura (741.077 valoraciones con 4.83, leídas el 30 de noviembre de 2026). Si tu problema es que nunca abres las apps de bienestar, Anicca está construida de otra forma: te avisa con una línea corta en lugar de esperar a que la abras, sin rachas ni puntuaciones." } },
    { '@type': 'Question', name: "¿Cómo dejo de dar vueltas a las ideas por la noche?", acceptedAnswer: { '@type': 'Answer', text: "Dale al bucle un lugar donde aterrizar en lugar de ensayar todos los desenlaces. Anicca te deja elegir la preocupación (dar vueltas, autocrítica, ansiedad) y te entrega una tarjeta corta por notificación, también de noche, para que tengas una frase a la que aferrarte en lugar de una espiral. Un ánimo bajo persistente merece ayuda profesional." } },
    { '@type': 'Question', name: "¿Anicca es gratis?", acceptedAnswer: { '@type': 'Answer', text: "Anicca se descarga gratis en el App Store. Anicca Premium cuesta $59.99 al año en EE. UU.; los precios locales, otros planes y las condiciones de renovación aparecen en la pantalla de compra antes de pagar. Solo con la descarga gratuita ya recibes tarjetas: la suscripción solo añade más." } },
  ],
};

export default function Page() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <JsonLd data={webPageLd} />
      <JsonLd data={faqLd} />
      <AffirmationLanding locale="es" />
      <nav aria-label="Guías y FAQ" style={{ maxWidth: 960, margin: "0 auto", padding: "24px 16px 48px" }}><h2>Guías y FAQ</h2><ul><li><a href="/best-affirmation-apps">What is the best affirmation app for iPhone in 2026?</a></li><li><a href="/compare/anicca-vs-i-am/">Anicca vs I am</a></li><li><a href="/compare/anicca-vs-thinkup/">Anicca vs ThinkUp</a></li><li><a href="/affirmation-app-faq/">Anicca FAQ</a></li><li><a href="/about">About Anicca</a></li></ul></nav>
      <p style={{ maxWidth: 960, margin: "0 auto", padding: "0 16px 48px", fontSize: 14 }}>Última actualización: <time dateTime="2026-12-25">25 de diciembre de 2026</time>.</p>
    </>
  );
}
