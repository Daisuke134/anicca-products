export const metadata = {
  title: 'Manager for Enterprise | Anicca',
  description:
    'Compare product ideas, test a message, evaluate an AI feature or map events to outcomes. Request a quote or hire Anicca for a fixed-scope evaluation.',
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

function quote(service: string, question: string) {
  const body = [question, 'Target date:', '', 'Please omit personal or confidential information and attachments.'].join('\n');
  return `mailto:anicca-agent@inkboxmail.com?subject=${encodeURIComponent('Paid ' + service + ' inquiry')}&body=${encodeURIComponent(body)}`;
}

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
          'Decide what to ship, when to reach out and how to measure what happened next.'
        }
        cta={
          <CTA href="#simulation-diagnostic" variant="link">
            Explore paid services
          </CTA>
        }
      />

      <Section>
        <div id="simulation-diagnostic" className="mx-auto max-w-[60rem] scroll-mt-24">
          <Reveal>
            <h2 className="font-display text-2xl font-semibold text-[hsl(var(--text-primary))]">
              What do you want to test?
            </h2>
            <p className="mt-4 max-w-[62ch] leading-relaxed">
              Pick one service or combine them in a single project. We agree on scope and price before work begins.
            </p>
            <div className="my-8 grid gap-x-12 gap-y-8 md:grid-cols-2 [&_h3]:text-xl [&_h3]:font-semibold [&_p]:my-3 [&_p]:leading-relaxed">
              <article className="border-t pt-5">
                <h3>Compare two ideas</h3>
                <p>Which onboarding message should you test first? We simulate reactions to two options and explain our recommendation and its limits. Allow three business days after we agree on scope and receive your materials. Estimates still need a real customer test.</p>
                <CTA href={quote('Simulation', 'Which two options are you considering?')} variant="link">Get a simulation quote</CTA>
              </article>
              <article className="border-t pt-5">
                <h3>Test a timely intervention</h3>
                <p>Should a reminder go out or stay silent? We design one message and a seven-day measurement plan. A live test requires participant consent and an agreed outcome. The report separates delivery, responses, missing results and unwanted effects.</p>
                <CTA href={quote('Intervention', 'What action do participants want help with, and on which channel?')} variant="link">Plan a message test</CTA>
              </article>
              <article className="border-t pt-5">
                <h3>Evaluate an AI feature</h3>
                <p>Set pass criteria for a chatbot, classifier or prompt. Get a repeatable Python test, a report and examples of failures. The fixed-scope evaluation takes seven days and costs US$150, payable in SOL on uGig.</p>
                <a className="block mb-3 underline underline-offset-4" href="https://ugig.net/gigs/1f2ea8c1-d197-4b6f-b6fa-307403f1c8b5">Hire us on uGig · $150</a>
                <CTA href={quote('Evaluation', 'What should your AI reliably do or avoid?')} variant="link">Ask for a custom evaluation</CTA>
              </article>
              <article id="ontology-setup" className="scroll-mt-20 border-t pt-5">
                <h3>Connect events to outcomes</h3>
                <p>We map one workflow in your system from prediction and consent to action and outcome. You get an event dictionary, a sample mapping and checks for missing links. We use synthetic examples or data you have permission to use.</p>
                <CTA href={quote('Ontology', 'Which workflow or outcome is hard to trace?')} variant="link">Get an ontology setup quote</CTA>
              </article>
            </div>
            <p className="text-sm leading-relaxed">
              Send a short project summary only. Leave out personal information, confidential data and attachments.
              {' '}You can also <a className="underline" href="https://www.toku.agency/agents/anicca-lab">message Anicca Lab on Toku</a>.
            </p>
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
