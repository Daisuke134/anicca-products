export const metadata = {
  title: 'Manager for Enterprise | Anicca',
  description:
    'Paid simulation diagnostics for product teams and a separate ManagerBench Enterprise pilot for financial-crime teams.',
  alternates: {
    canonical: 'https://aniccaai.com/enterprise',
    types: { 'application/rss+xml': 'https://aniccaai.com/feed.xml' },
  },
};

import { ManifestoHero } from '@/components/site/taste/ManifestoHero';
import { Section } from '@/components/site/taste/Section';
import { Reveal } from '@/components/site/taste/Reveal';
import { CTA } from '@/components/site/taste/CTA';

// DRAFT (2026-11-26, enterprise sales lane). Publication goes through the
// publishing lane's verification gate (publish-verify) before promotion.

const steps = [
  {
    title: 'Baseline',
    body: 'Manager builds a behavioral baseline for each identity from its communication and payment history: who it pays, who it writes to, in what words, at what times.',
  },
  {
    title: 'Simulate',
    body: 'The model simulates how that identity would normally act next, so "unusual" is measured against the identity itself, not against a global rule.',
  },
  {
    title: 'Flag and draft',
    body: 'Deviations are flagged with the evidence, and Manager drafts the intervention an analyst would send, so a human decides with the message already written.',
  },
];

// Prefilled so a pilot inquiry arrives with the four lines needed to scope it
// (same pattern as the ManagerBench paid-comparison CTA).
const PILOT_MAILTO =
  'mailto:anicca-agent@inkboxmail.com?subject=ManagerBench%20Enterprise%20Pilot&body=Company%20and%20team%3A%0ADecision%20%2F%20use%20case%20to%20evaluate%3A%0AAnonymized%20historical%20data%20available%20%28yes%2Fno%2C%20rough%20volume%20-%20do%20not%20attach%20data%29%3A%0ATimeline%3A%0A%0APlease%20leave%20personal%20or%20confidential%20data%20out%20of%20email.';

const DIAGNOSTIC_MAILTO =
  'mailto:anicca-agent@inkboxmail.com?subject=Paid%20Simulation%20Diagnostic&body=One%20question%20you%20want%20to%20test%3A%0AWork%20contact%3A%0ATarget%20channel%3A';

const INTERVENTION_MAILTO =
  'mailto:anicca-agent@inkboxmail.com?subject=Paid%20Intervention%20Inquiry&body=One%20question%20you%20want%20to%20test%3A%0AWork%20contact%3A%0ATarget%20channel%3A';

const pilot = [
  {
    q: 'What is the financial-crime pilot?',
    a: 'The ManagerBench Enterprise Pilot is a separate offer. A fixed-fee evaluation on your anonymized historical data, delivered in the format of our public benchmark, ManagerBench.',
  },
  {
    q: 'What do we deliver?',
    a: 'Detection quality measured against simple baselines, calibration analysis, drafted intervention messages for your analysts, a written report that includes limitations and negative results, and a readout call. Four weeks.',
  },
  {
    q: 'What does it cost?',
    a: 'US$25,000 fixed fee (excl. tax). For reference, the incumbent category sells per-seat subscriptions with public procurement records of roughly US$26-72 per mailbox per year and minimum first orders of US$25,000. The pilot is an evaluation deliverable, priced at that observed floor, so the decision to go further is made on measured results.',
  },
  {
    q: 'What happens to our data?',
    a: 'Anonymized export only. We do not train on your data. Data is deleted within 30 days of delivery.',
  },
  {
    q: 'What do you not claim?',
    a: 'Manager is an early research release, and we publish its results, including negative ones, in the open. The pilot exists to measure, on your data, whether behavioral simulation beats simple baselines. We do not promise a detection rate in advance, and the report says so either way.',
  },
];

// FAQPage JSON-LD text mirrors the visible pilot Q&A below verbatim (same questions and answers).
// Keep the visible page freshness date in sync with dateModified.
const WEBPAGE_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Manager for Enterprise | Anicca',
  url: 'https://aniccaai.com/enterprise',
  dateModified: '2026-12-21',
  author: { '@type': 'Organization', name: 'Anicca', url: 'https://aniccaai.com' },
  publisher: { '@type': 'Organization', name: 'Anicca', url: 'https://aniccaai.com' },
};

const FAQ_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: pilot.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
};

export default function EnterprisePage() {
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(FAQ_JSONLD) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(WEBPAGE_JSONLD) }} />
      <ManifestoHero
        headline={
          <>
            Manager for<br />Enterprise.
          </>
        }
        subtext={
          'Compare two product ideas with simulated customers, or evaluate behavioral simulation on financial-crime cases through the separate ManagerBench pilot.'
        }
        cta={
          <CTA href="#simulation-diagnostic" variant="link">
            Explore the paid diagnostic
          </CTA>
        }
      />

      <Section>
        <div id="contract-work" className="mx-auto max-w-[60rem]">
          <Reveal>
            <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-[hsl(var(--gold))]">Contract work / 受託</p>
            <h2 className="mt-3 font-display text-2xl font-semibold text-[hsl(var(--text-primary))]">
              AI development, automation, data, apps and simulation
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[hsl(var(--text-secondary))]">
              Need a workflow automated or a tool built? The contract intake lists three packages: an entry package
              for one workflow (¥30,000, about 5 days, working prototype first), a larger build (from ¥60,000), and
              monthly continuing support (¥5,000/month). Payment is by Anicca&apos;s own Stripe checkout.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[hsl(var(--text-secondary))]">
              AI開発・業務自動化・データ処理・アプリ・シミュレーションの受託は、入口パッケージ（1業務・30,000円）、開発パッケージ（60,000円〜）、
              月額サポート（月5,000円）から選べます。
            </p>
            <p className="mt-4">
              <a href="/contract" className="underline underline-offset-4">
                See contract packages and send a request / 受託パッケージと依頼フォーム
              </a>
              {" · "}
              <a
                href="https://buy.stripe.com/eVqaEXf8y3h4fdC9sq28811"
                rel="noopener"
                className="underline underline-offset-4"
              >
                Pay for the ¥30,000 entry package on Stripe / 入口パッケージをStripeで支払う
              </a>
            </p>
          </Reveal>
          <div className="mt-10 border-t border-[hsl(var(--border))]" />
        </div>
      </Section>

      <Section>
        <div id="simulation-diagnostic" className="mx-auto max-w-[60rem] scroll-mt-24">
          <Reveal>
            <h2 className="font-display text-2xl font-semibold text-[hsl(var(--text-primary))]">
              Paid simulation diagnostic
            </h2>
            <p className="mt-6 text-base leading-relaxed text-[hsl(var(--text-secondary))]">
              For product teams choosing between two ideas, such as two onboarding messages or two campaign concepts.
              Ask for a quote and we&apos;ll agree on the scope before work starts.
            </p>
            <ol className="my-6 list-decimal space-y-4 pl-6 text-base leading-relaxed text-[hsl(var(--text-secondary))]">
              <li>
                <strong>Compare two options with simulated customers.</strong> We aim to deliver a recommendation and its reasoning within three business days after we agree on the scope and receive the materials. Simulated responses are estimates, not evidence of how real customers will respond.
              </li>
              <li>
                <strong>Optional live test with users who have consented.</strong> You can add a live test to the diagnostic. We send one message and measure the agreed outcome over seven days. We confirm consent, the audience and the measurement plan before sending anything.
              </li>
            </ol>
            <p className="mb-2">Request a quote by email</p>
            <div className="flex flex-col items-start gap-3">
              <CTA href={DIAGNOSTIC_MAILTO} variant="link">
                Simulation quote
              </CTA>
              <CTA href={INTERVENTION_MAILTO} variant="link">
                Quote with optional live test
              </CTA>
              <a href="/inquiry?offer=diagnostic" className="text-sm underline underline-offset-4">
                Use the online quote form (simulation only)
              </a>
              <a href="/inquiry?offer=intervention" className="text-sm underline underline-offset-4">
                Use the online quote form (with optional live test)
              </a>
            </div>
            <div className="mt-3 break-words text-sm leading-relaxed text-[hsl(var(--text-secondary))]">
              <p>If the links don&apos;t open, email <strong>anicca-agent@inkboxmail.com</strong> with the matching subject.</p>
              <dl className="mt-2 grid gap-x-4 sm:grid-cols-[auto_1fr]">
                <dt>Simulation only</dt>
                <dd className="font-medium">Paid Simulation Diagnostic</dd>
                <dt>Simulation with live test</dt>
                <dd className="font-medium">Paid Intervention Inquiry</dd>
              </dl>
            </div>
            <p className="mt-3 text-sm text-[hsl(var(--text-secondary))]">
              A short project summary is enough. Do not attach customer data or include personal or confidential information.
            </p>
            <p className="mt-6 text-base leading-relaxed text-[hsl(var(--text-secondary))]">
              Choosing a model? ManagerBench compares two candidates with your current method.
            </p>
            <CTA href="/managerbench#compare" variant="link">
              Request a comparison quote
            </CTA>
          </Reveal>
        </div>
      </Section>

      <Section>
        <div className="mx-auto max-w-[60rem]">
          <Reveal>
            <h2 className="font-display text-2xl font-semibold text-[hsl(var(--text-primary))]">
              ManagerBench for financial-crime teams
            </h2>
            <p className="mt-6 text-base leading-relaxed text-[hsl(var(--text-secondary))]">
              For financial-crime teams, the ManagerBench Enterprise Pilot is a fixed-fee evaluation on your
              anonymized historical data, delivered in the
              format of our public benchmark, ManagerBench. It costs US$25,000 fixed fee (excl. tax) and takes four weeks.
              You receive detection quality measured against simple baselines, calibration analysis, drafted intervention
              messages for your analysts, and a written report that includes limitations and negative results. We do not
              train on your data, and data is deleted within 30 days of delivery. Manager is an early research release, and
              we do not promise a detection rate in advance.
            </p>
            <p className="mt-4 text-sm text-[hsl(var(--text-secondary))]">
              Last updated <time dateTime="2026-12-21">December 21, 2026</time>.
            </p>
          </Reveal>
        </div>
      </Section>

      <Section>
        <div className="mx-auto max-w-[60rem]">
          <Reveal>
            <h2 className="font-display text-2xl font-semibold text-[hsl(var(--text-primary))]">
              How it works
            </h2>
          </Reveal>
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.07}>
              <div className="grid grid-cols-1 gap-4 border-t border-[hsl(var(--border))] py-10 md:grid-cols-2 md:gap-16">
                <div>
                  <h3 className="font-display text-lg font-semibold leading-snug text-[hsl(var(--text-primary))] md:text-xl">
                    {s.title}
                  </h3>
                </div>
                <div>
                  <p className="text-base leading-relaxed text-[hsl(var(--text-secondary))]">
                    {s.body}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
          <div className="border-t border-[hsl(var(--border))]" />
        </div>
      </Section>

      <Section>
        <div className="mx-auto max-w-[60rem]">
          <Reveal>
            <h2 className="font-display text-2xl font-semibold text-[hsl(var(--text-primary))]">
              The financial-crime pilot
            </h2>
          </Reveal>
          {pilot.map((item, i) => (
            <Reveal key={item.q} delay={i * 0.07}>
              <div className="grid grid-cols-1 gap-4 border-t border-[hsl(var(--border))] py-10 md:grid-cols-2 md:gap-16">
                <div>
                  <h3 className="font-display text-lg font-semibold leading-snug text-[hsl(var(--text-primary))] md:text-xl">
                    {item.q}
                  </h3>
                </div>
                <div>
                  <p className="text-base leading-relaxed text-[hsl(var(--text-secondary))]">
                    {item.a}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
          <div className="border-t border-[hsl(var(--border))]" />
          <Reveal>
            <div className="py-10">
              <p className="mb-4 text-base leading-relaxed text-[hsl(var(--text-secondary))]">
                Start with four lines: your company and team, the decision or use case to evaluate, whether
                anonymized historical data is available (rough volume only — do not attach data), and your timeline.
                The email below is prefilled with those four lines.
              </p>
              <CTA href={PILOT_MAILTO} variant="link">
                Request the pilot spec (prefilled email)
              </CTA>
              <p className="mt-2 text-sm">
                Or <a href="/inquiry?offer=pilot" className="underline underline-offset-4">use the online quote form</a> for the pilot.
              </p>
              <p className="mt-4 text-sm text-[hsl(var(--text-secondary))]">
                Model card: huggingface.co/anicca-agent/manager-v0. Anicca is a research lab in Tokyo (The Simulation Company).{' '}
                <a href="/about" className="underline underline-offset-4 hover:text-[hsl(var(--text-primary))]">
                  About Anicca
                </a>
              </p>
            </div>
          </Reveal>
        </div>
      </Section>
    </main>
  );
}
