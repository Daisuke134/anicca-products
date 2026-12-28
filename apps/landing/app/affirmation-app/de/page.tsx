{/* astryx-exception-file: DE entry page mirrors the tracked EN/JA landing entry pages (same nav/footer inline-style pattern), no new design surface */}
import AffirmationLanding from '@/components/affirmation/AffirmationLanding';
import JsonLd from '@/components/JsonLd';

export const metadata = {
  title: "Anicca – Buddhistischer KI-Guide für iPhone | Sprich über Meditation und Leben",
  description:
    "Anicca ist ein KI-Ältester, der von den Lehren des Theravada-Buddhismus geleitet wird. Sprich über Meditation und Leben und nutze den Tab Reflexion, um die fünf Silas zu prüfen und gute Taten und Meditationsminuten festzuhalten. Kostenlos im App Store.",
  alternates: {
    canonical: 'https://aniccaai.com/affirmation-app/de',
    languages: {
      en: 'https://aniccaai.com/affirmation-app',
      ja: 'https://aniccaai.com/affirmation-app/ja',
      de: 'https://aniccaai.com/affirmation-app/de',
    },
    // RSS parity with app/layout.tsx (same pattern as the EN/JA/ES/FR entry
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
  name: 'Anicca – Buddhistischer KI-Guide',
  alternateName: 'Anicca',
  applicationCategory: 'HealthApplication',
  operatingSystem: 'iOS 16.6+',
  inLanguage: 'de',
  url: 'https://aniccaai.com/affirmation-app/de',
  description: metadata.description,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  downloadUrl: `${APP_STORE_URL}?pt=93486075&ct=affirmation_app_de&mt=8`,
  sameAs: SAME_AS,
  publisher: { '@type': 'Organization', name: 'Anicca', url: 'https://aniccaai.com', sameAs: SAME_AS },
};

const webPageLd = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: metadata.title,
  url: 'https://aniccaai.com/affirmation-app/de',
  dateModified: '2026-12-25',
};

const faqLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    { '@type': 'Question', name: "Was ist Anicca?", acceptedAnswer: { '@type': 'Answer', text: "Anicca ist ein KI-Ältester, der von den Lehren des Theravada-Buddhismus geleitet wird. Schreib, was dich beschäftigt, und starte ein Gespräch über eine Sorge oder deine Meditationspraxis. Im Tab Reflexion kannst du die fünf Silas prüfen und, wenn du magst, gute Taten und Meditationsminuten festhalten; diese Aufzeichnungen bleiben auf diesem Gerät. Bevor du mit dem Chatten beginnst, kannst du sehen, welche Daten an den KI-Anbieter gesendet werden, und entscheiden, ob du zustimmst. Es ist ein Unterstützungswerkzeug, keine medizinische Behandlung." } },
    { '@type': 'Question', name: "Wie erhalte ich Karten?", acceptedAnswer: { '@type': 'Answer', text: "Wähle die Themen, bei denen du Unterstützung willst, und erlaube Mitteilungen auf deinem iPhone, wenn die Zeile tagsüber ankommen soll. Die Berechtigung verwaltest du jederzeit in den iPhone-Einstellungen. Du kannst auch ein Widget auf dem Sperrbildschirm hinzufügen, damit eine neue Zeile da ist, wenn du zum Telefon greifst. Einmal eingerichtet ist das Öffnen der App optional." } },
    { '@type': 'Question', name: "Was bedeutet Anicca?", acceptedAnswer: { '@type': 'Answer', text: "Anicca ist ein Pāli-Wort für Vergänglichkeit: Dinge ändern sich, auch das Gefühl, in dem du gerade bist. Diese Idee steht hinter dem sanften Ton der App. Die Karten sind so geschrieben, dass sie kurz, konkret und glaubwürdig sind, nicht als Befehl, positiv zu bleiben. Der Name ist auch der Name des Unternehmens, das die App macht." } },
    { '@type': 'Question', name: "Was kostet es?", acceptedAnswer: { '@type': 'Answer', text: "Anicca ist kostenlos zum Herunterladen. Anicca Premium kostet in den USA $59.99 pro Jahr. Lokale Preise, verfügbare Pläne und Verlängerungsbedingungen erscheinen vor der Zahlung auf dem Kaufbildschirm. Prüfe diesen Bildschirm, nicht einen Blogbeitrag, für den Preis in deinem Land." } },
    { '@type': 'Question', name: "Welche iPhones werden unterstützt?", acceptedAnswer: { '@type': 'Answer', text: "Anicca verlangt iOS 16.6 oder neuer, die Kompatibilität, die am 25. Dezember 2026 im App Store angegeben ist (Version 1.12.7). Ältere iPhones, die dieses System nicht ausführen können, werden nicht unterstützt. Prüfe die aktuelle Kompatibilität im App Store, bevor du herunterlädst." } },
    { '@type': 'Question', name: "Wo kann ich mehr über Privatsphäre lesen?", acceptedAnswer: { '@type': 'Answer', text: "Die Datenschutzerklärung ist von der App-Store-Seite und von dieser Website verlinkt. Lies dieses Dokument, um zu erfahren, wie deine Daten behandelt werden. Das Produkt ist so gebaut, dass du die Karten ohne Social Feed und öffentliches Profil nutzen kannst." } },
    { '@type': 'Question', name: "Was tue ich, wenn ich mich schlecht fühle?", acceptedAnswer: { '@type': 'Answer', text: "Tu eine kleine, freundliche Sache, statt darauf zu warten, dass es dir besser geht. Anicca sendet eine kurze, konkrete Zeile auf dein iPhone zu dem Zeitpunkt, den Anicca für dich wählt, damit die Worte dich in dem Moment erreichen, in dem du kämpfst. Es ist ein Unterstützungswerkzeug, kein Ersatz für Hilfe von Fachleuten." } },
    { '@type': 'Question', name: "Welche App ist die beste bei geringem Selbstwert?", acceptedAnswer: { '@type': 'Answer', text: "Wenn du die größte Bibliothek mit den meisten Bewertungen willst, bin es ich: I am – Daily Affirmations ist die sichere Wahl (741.077 Bewertungen bei 4.83, gelesen am 30. November 2026). Wenn dein Problem ist, dass du Wellness-Apps nie öffnest, ist Anicca anders gebaut: Sie meldet sich mit einer kurzen Zeile, statt zu warten, dass du sie öffnest, ohne Serien oder Punktzahlen." } },
    { '@type': 'Question', name: "Wie höre ich nachts auf zu grübeln?", acceptedAnswer: { '@type': 'Answer', text: "Gib dem Kreislauf einen Ort zum Landen, statt jedes Ergebnis durchzuspielen. Anicca lässt dich das Thema wählen (Grübeln, Selbstkritik, Angst) und liefert eine kurze Karte per Mitteilung, auch nachts, damit du einen Satz in der Hand hast statt einer Spirale. Anhaltend schlechte Stimmung verdient professionelle Hilfe." } },
    { '@type': 'Question', name: "Ist Anicca kostenlos?", acceptedAnswer: { '@type': 'Answer', text: "Anicca ist kostenlos im App Store erhältlich. Anicca Premium kostet in den USA $59.99 pro Jahr; lokale Preise, andere Pläne und Verlängerungsbedingungen erscheinen vor der Zahlung auf dem Kaufbildschirm. Schon der kostenlose Download sendet Karten: Das Abo fügt nur mehr hinzu." } },
  ],
};

export default function Page() {
  return (
    <>
      <JsonLd data={jsonLd} />
      <JsonLd data={webPageLd} />
      <JsonLd data={faqLd} />
      <AffirmationLanding locale="de" />
      <nav aria-label="Guides und FAQ" style={{ maxWidth: 960, margin: "0 auto", padding: "24px 16px 48px" }}><h2>Guides und FAQ</h2><ul><li><a href="/best-affirmation-apps">What is the best affirmation app for iPhone in 2026?</a></li><li><a href="/compare/anicca-vs-i-am/">Anicca vs I am</a></li><li><a href="/compare/anicca-vs-thinkup/">Anicca vs ThinkUp</a></li><li><a href="/affirmation-app-faq/">Anicca FAQ</a></li><li><a href="/about">About Anicca</a></li></ul></nav>
      <p style={{ maxWidth: 960, margin: "0 auto", padding: "0 16px 48px", fontSize: 14 }}>Zuletzt aktualisiert: <time dateTime="2026-12-25">25. Dezember 2026</time>.</p>
    </>
  );
}
