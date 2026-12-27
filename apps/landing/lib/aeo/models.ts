import { ANICCA_FACTS } from "./facts";
import type { AeoFaq, AeoLink } from "./uses";

export type ModelPage = {
  slug: string;
  h1: string;
  title: string;
  description: string;
  answer: string;
  sections: { heading: string; body: string[] }[];
  faq: AeoFaq[];
  related: AeoLink[];
  checked: string;
};

export const MODELS_HUB = {
  h1: "Models and capabilities",
  title: "Models and capabilities | Anicca",
  description:
    "Honest notes on how Anicca works: Manager (the behavior model, still research), the iPhone delivery surfaces (widgets, Live Activity), and how the current app chooses what the elder offers. Checked 2026-12-27.",
  intro:
    "These pages explain the capability layer in plain language and keep research separate from what ships. In the current App Store release an AI elder offers one Buddhist practice at a time, chosen by the hour and what you have done today. No Manager model serves the product today.",
  quizLink: {
    href: "/affirmation-app/en/quiz",
    label: "Mind Habits Quiz",
    note: "Free 12-question quiz that maps a mind-habit pattern and gives one line to try tonight. Not a medical diagnosis.",
  } as AeoLink & { note: string },
};

export const MODEL_PAGES: ModelPage[] = [
  {
    slug: "manager-behavior-model",
    h1: "Manager: the behavior model (research status)",
    title: "Manager: the behavior model (research status) | Anicca",
    description:
      "What Manager is, what it is not yet, and where the research stands: a behavior model aiming to predict responses and choose an intervention. No Manager model serves the product today. Checked 2026-12-20.",
    answer:
      "Manager is Anicca's research direction: one model that predicts which stimulus produces which state in a person and chooses the intervention. It does not serve the Anicca app today. In the current App Store release the elder’s offer follows the hour and what you have done today.",
    sections: [
      {
        heading: "What Manager aims to do",
        body: [
          "Manager is a behavior foundation model: given a stimulus (a word, a nudge, a moment), predict the response, learn from stimulus to response and cause to effect, and choose the stimulus that elicits the response you want.",
          "The long-term idea is simulation before action: try interventions inside the model and send only what works into real life. That is a research program, not a claim about the shipped app.",
        ],
      },
      {
        heading: "Where the research stands (checked 2026-11-16 to 2026-12-20)",
        body: [
          "Manager v1 finished as an honest negative result: it scored below the base model and below random on the bench frame (checked 2026-11-16). That result is published, not hidden.",
          "Public research artifacts exist on Hugging Face: anicca-agent/manager-v0 (Apache-2.0, a SmolLM2-135M adapter) and anicca-agent/manager-v2. Read the model cards for what each artifact is and is not.",
          "Write-ups on the blog cover the honest negative results: /blog/manager-behaviorbench-first-run-en and /blog/manager-bfm-control-arms-en.",
        ],
      },
      {
        heading: "What the app does today",
        body: [
          "In the current App Store release (version 1.13.0, released 2026-12-27) an AI elder offers one practice at a time: a talk, an awareness bell, a sit, a kind deed or a look back. The offer follows the hour and what you have done today.",
          "No Manager model serves the product today. The loop is not closed yet.",
        ],
      },
      {
        heading: "What this page does not claim",
        body: [
          "No claim to certify awakening, and no claim that a model can predict any person perfectly. Anicca is a support tool, not a medical treatment.",
          "We do not present other companies' benchmark numbers as Anicca results.",
        ],
      },
    ],
    faq: [
      {
        q: "Does Manager power the Anicca app today?",
        a: "No. No Manager model serves the product today. In the current App Store release the elder’s offer follows the hour and what you have done today.",
      },
      {
        q: "What is Manager?",
        a: "Anicca's research direction: a behavior foundation model that predicts which stimulus produces which state in a person, learns from stimulus to response and cause to effect, and chooses the intervention.",
      },
      {
        q: "Where can I see the research results?",
        a: "The blog posts /blog/manager-behaviorbench-first-run-en and /blog/manager-bfm-control-arms-en, and the public Hugging Face models anicca-agent/manager-v0 and anicca-agent/manager-v2. Manager v1 was an honest negative result (checked 2026-11-16).",
      },
      {
        q: "Does Anicca claim to cure or diagnose anything?",
        a: "No. Anicca is a support tool, not a medical treatment or diagnosis. No claim to certify awakening.",
      },
    ],
    related: [
      { href: "/models/live-activities-nudges", label: "How Anicca reaches you: bells, widgets, Live Activity" },
      { href: "/models/timed-personal-lines", label: "How the elder chooses what to offer" },
      { href: "/blog/manager-behaviorbench-first-run-en", label: "BehaviorBench first run: an honest miss" },
      { href: "/blog/manager-bfm-control-arms-en", label: "The simplest baseline refused to lose" },
    ],
    checked: "2026-12-27",
  },
  {
    slug: "live-activities-nudges",
    h1: "How Anicca reaches you: bells, widgets and Live Activity",
    title: "Awareness bells, widgets and Live Activity | Anicca",
    description:
      "The iPhone surfaces Anicca uses: awareness bells by notification, Home Screen and Lock Screen widgets, and a Live Activity for walking meditation. Checked 2026-12-27.",
    answer:
      "Anicca reaches you in small surfaces: an awareness bell by notification, a Home Screen or Lock Screen widget, and a Live Activity while you walk. The current App Store release is 1.13.0 (checked 2026-12-27).",
    sections: [
      {
        heading: "The surfaces in the shipped iOS source",
        body: [
          "Awareness bell: a short word or question by notification during the day, such as “Are you aware right now?”.",
          "Home Screen and Lock Screen widgets: today’s noticing, good deeds and your days of practice, without opening the app.",
          "Live Activity: walking meditation shows your time on the Lock Screen (ElderPracticeLiveActivity.swift in apps/mobile/anicca-ios/AniccaWidget).",
        ],
      },
      {
        heading: "What is verified, and how",
        body: [
          "Checked 2026-12-27: Daisuke134/anicca main contains the widget and ElderPracticeLiveActivity files, and the App Store listing names the bells and the time on the Lock Screen.",
          "Checked 2026-12-27 via the public iTunes Lookup API: the current US App Store release is version 1.13.0, released 2026-12-27, iOS 16.6 or later.",
          "This page describes the source on main; features can differ between builds. Check the live App Store listing and the app itself before relying on a surface.",
        ],
      },
      {
        heading: "Why small surfaces matter",
        body: [
          "A long session asks for time you may not have. A bell asks for one breath. That is where a daily practice can begin.",
          "No Manager model serves the product today.",
        ],
      },
    ],
    faq: [
      {
        q: "Does Anicca have a Lock Screen widget?",
        a: "Yes. It shows today’s noticing, good deeds and your days of practice. The same widget is available for the Home Screen (checked in the iOS source, 2026-12-27).",
      },
      {
        q: "Does Anicca have a Live Activity?",
        a: "Yes, for walking meditation: the Lock Screen shows your time while you walk (App Store listing, checked 2026-12-27).",
      },
      {
        q: "Can I use Anicca without notifications?",
        a: "Yes. Without them the bells do not reach you, but the elder still has one practice ready whenever you open the app.",
      },
      {
        q: "Is Anicca free?",
        a: ANICCA_FACTS.price,
      },
    ],
    related: [
      { href: "/models/timed-personal-lines", label: "How the elder chooses what to offer" },
      { href: "/models/manager-behavior-model", label: "Manager: the behavior model (research status)" },
      { href: "/uses/stop-doomscrolling", label: "Use case: stop doomscrolling at night" },
    ],
    checked: "2026-12-27",
  },
  {
    slug: "timed-personal-lines",
    h1: "How the elder chooses what to offer",
    title: "How the elder chooses what to offer | Anicca",
    description:
      "Plain-language look at the shipped logic in Anicca today: the hour, what you have done today, and one practice at a time. No Manager model serves the product today. Checked 2026-12-27.",
    answer:
      "The elder looks at two things: the hour, and what you have already done today. In the morning it starts with a talk, then a sit. In the afternoon it offers noticing, a kind deed or a walk. In the evening it offers a sit and a look back. No Manager model is choosing today.",
    sections: [
      {
        heading: "What happens in a day",
        body: [
          "In the first minute the elder greets you and asks what is weighing on you.",
          "After that it offers one practice at a time. When you finish one, it offers the next one that fits the hour, or tells you that today is complete.",
          "Awareness bells arrive by notification during the day, and a water jar fills a little on each day you practice.",
        ],
      },
      {
        heading: "What has not happened yet",
        body: [
          "There is no closed simulation loop in the product today, and no Manager model serves the product today.",
          "Anicca is a support tool, not a medical treatment. It does not diagnose anything.",
        ],
      },
      {
        heading: "How to check these claims",
        body: [
          "https://aniccaai.com/llms.txt and https://aniccaai.com/company.md state the current product truth in plain text.",
          "The US App Store listing for Anicca (id6755129214) was version 1.13.0, released 2026-12-27 (checked 2026-12-27 via iTunes Lookup). The rules are in ElderPath.swift in Daisuke134/anicca.",
        ],
      },
    ],
    faq: [
      {
        q: "How does the elder choose what to offer?",
        a: "By the hour and by what you have already done today. If you have not heard a talk this morning, it offers one; if you have not sat this evening, it offers a sit. No Manager model serves the product today.",
      },
      {
        q: "Do I have to choose a practice?",
        a: "No. That is the point of the design: the elder already has one thing ready when you open the app.",
      },
      {
        q: "Is there a chat in Anicca?",
        a: "Not in 1.13.0. The elder speaks and you answer by tapping. Earlier versions had a text chat.",
      },
      {
        q: "What comes next?",
        a: "Research on choosing what to offer with a model that simulates responses. That model, Manager, does not serve the product today.",
      },
    ],
    related: [
      { href: "/models/live-activities-nudges", label: "How Anicca reaches you: bells, widgets, Live Activity" },
      { href: "/models/manager-behavior-model", label: "Manager: the behavior model (research status)" },
      { href: "/affirmation-app/en/quiz", label: "Mind Habits Quiz (free)" },
    ],
    checked: "2026-12-27",
  },
];

export function findModelPage(slug: string): ModelPage | undefined {
  return MODEL_PAGES.find((p) => p.slug === slug);
}

export function allModelSlugs(): string[] {
  return MODEL_PAGES.map((p) => p.slug);
}
