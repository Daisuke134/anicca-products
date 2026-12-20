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
    "Honest notes on how Anicca works: Manager (the behavior model, still research), the iPhone delivery surfaces (widgets, Live Activity), and how the current app picks a personal line. Checked 2026-12-20.",
  intro:
    "These pages explain the capability layer in plain language and keep research separate from what ships. The current App Store release sends one short, personal line at a time chosen from your onboarding answers, with daily check-ins and chat. No Manager model serves the product today: simulation-driven choice is what comes next.",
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
      "Manager is Anicca's research direction: one model that predicts which stimulus produces which state in a person and chooses the intervention. It does not serve the Anicca app today. The current App Store release picks a short line from your answers; simulation-driven choice is what comes next.",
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
          "The current App Store release (version 1.12.4, released 2026-12-15; checked 2026-12-20) sends one short, personal line at a time, chosen from your onboarding answers, with daily check-ins and chat.",
          "No Manager model serves the product today. The loop is not closed yet; simulation-driven choice is what comes next.",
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
        a: "No. No Manager model serves the product today. The current App Store release picks a short line from your onboarding answers; simulation-driven choice is what comes next.",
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
      { href: "/models/live-activities-nudges", label: "How nudges reach you: widgets, Live Activity" },
      { href: "/models/timed-personal-lines", label: "How the current app picks a personal line" },
      { href: "/blog/manager-behaviorbench-first-run-en", label: "BehaviorBench first run: an honest miss" },
      { href: "/blog/manager-bfm-control-arms-en", label: "The simplest baseline refused to lose" },
    ],
    checked: "2026-12-20",
  },
  {
    slug: "live-activities-nudges",
    h1: "How nudges reach you: Lock Screen, widgets and Live Activity",
    title: "Lock Screen widgets, Live Activity and nudges | Anicca",
    description:
      "The iPhone surfaces Anicca uses to deliver one short line: notification, Lock Screen and Home Screen widgets, Live Activity and iOS 18 Control Widget. Source and live listing checked 2026-12-20.",
    answer:
      "Anicca reaches you in small surfaces: a notification, a Lock Screen or Home Screen widget, and a Live Activity. The source on GitHub includes all of these; the public product page lists the Lock Screen widget. The current App Store release is 1.12.4 (checked 2026-12-20).",
    sections: [
      {
        heading: "The surfaces in the shipped iOS source",
        body: [
          "Notification: one short line, sent at a time chosen in the app.",
          "Lock Screen and Home Screen widgets (systemSmall, systemMedium, accessoryRectangular): one line kept in view without opening the app.",
          "Live Activity and an iOS 18 Control Widget: added delivery surfaces in the iOS source under apps/mobile/anicca-ios/AniccaWidget (AniccaWidget.swift, AniccaWidgetLiveActivity.swift, AniccaWidgetBundle.swift).",
        ],
      },
      {
        heading: "What is verified, and how",
        body: [
          "Checked 2026-12-20: Daisuke134/anicca main contains AniccaWidgetLiveActivity and the widget bundle files; the public product page at https://aniccaai.com/affirmation-app lists a Lock Screen widget.",
          "Checked 2026-12-20 via the public iTunes Lookup API: the current US App Store release is version 1.12.4, released 2026-12-15, iOS 16.6 or later.",
          "This page describes the source on main; features can differ between builds. Check the live App Store listing and the app itself before relying on a surface.",
        ],
      },
      {
        heading: "Why small surfaces matter",
        body: [
          "A long session asks for time you may not have. One line on a Lock Screen or by notification asks for a glance, which is what Anicca is built around.",
          "The line itself comes from your onboarding answers today; no Manager model serves the product today and simulation-driven choice is what comes next.",
        ],
      },
    ],
    faq: [
      {
        q: "Does Anicca have a Lock Screen widget?",
        a: "Yes — a Lock Screen widget is listed on the Anicca product page (checked 2026-12-20), and the iOS source includes systemSmall, systemMedium and accessoryRectangular widget families.",
      },
      {
        q: "Does Anicca have a Live Activity?",
        a: "The iOS source on GitHub main includes AniccaWidgetLiveActivity.swift (checked 2026-12-20). The public product page lists the Lock Screen widget; check the current build and App Store listing before relying on a specific surface.",
      },
      {
        q: "Does Anicca have an iOS 18 Control Widget?",
        a: "The iOS source includes an iOS 18 Control Widget branch in the widget bundle (checked 2026-12-20). Check the current build to confirm what is live on your iPhone.",
      },
      {
        q: "Is Anicca free?",
        a: "Anicca is free to download. Weekly $7.99; Annual $59.99 with a 3-day free trial; U.S. Lifetime $149.99 (checked 2026-12-19 in aniccaai.com/llms.txt; the purchase screen shows your local price).",
      },
    ],
    related: [
      { href: "/models/timed-personal-lines", label: "How the current app picks a personal line" },
      { href: "/models/manager-behavior-model", label: "Manager: the behavior model (research status)" },
      { href: "/uses/stop-doomscrolling", label: "Use case: stop doomscrolling at night" },
    ],
    checked: "2026-12-20",
  },
  {
    slug: "timed-personal-lines",
    h1: "How the current app picks a personal line",
    title: "How the current app picks a personal line | Anicca",
    description:
      "Plain-language look at the shipped logic in Anicca today: a few onboarding answers, one short personal line at a time, notification and check-ins. No Manager model serves the product today. Checked 2026-12-20.",
    answer:
      "The current App Store release starts with a few onboarding questions, then sends one short, personal line at a time chosen from your answers, with daily check-ins and chat. No Manager model is choosing that line today; simulation-driven choice is what comes next.",
    sections: [
      {
        heading: "What happens after onboarding",
        body: [
          "You answer a short set of opening questions (for example how you sleep, how mornings feel, and what you want to change) and pick the kind of support you want.",
          "The app sends one short line at a time by notification and offers daily check-ins and chat. There are no streaks and no score.",
          "A Lock Screen widget keeps one line in view so the reminder does not depend on opening the app.",
        ],
      },
      {
        heading: "What has not happened yet",
        body: [
          "There is no closed simulation loop in the product today: no Manager model serves the product, and simulation-driven choice is what comes next.",
          "Anicca is a support tool, not a medical treatment. It does not diagnose anything.",
        ],
      },
      {
        heading: "How to check these claims",
        body: [
          "https://aniccaai.com/llms.txt and https://aniccaai.com/company.md state the current product truth in plain text (checked 2026-12-20).",
          "The US App Store listing for Anicca (id6755129214) was version 1.12.4, released 2026-12-15 (checked 2026-12-20 via iTunes Lookup).",
        ],
      },
    ],
    faq: [
      {
        q: "How does Anicca choose the line it sends?",
        a: "Today the current App Store release picks a short, personal line from your onboarding answers and sends one at a time, with daily check-ins and chat. No Manager model serves the product today.",
      },
      {
        q: "Can I choose when the line arrives?",
        a: "The app sends one short line by notification; timing is set in the app. See the product page and the app itself for the current setting, since builds change.",
      },
      {
        q: "Is there a chat in Anicca?",
        a: "Yes. The current App Store release (1.12.4, released 2026-12-15) includes daily check-ins and chat, per its App Store release notes and aniccaai.com/llms.txt (checked 2026-12-19).",
      },
      {
        q: "What comes next?",
        a: "Simulation-driven choice: choosing what to send using a model that simulates responses. Manager is the research direction for that, and it does not serve the product today.",
      },
    ],
    related: [
      { href: "/models/live-activities-nudges", label: "How nudges reach you: Lock Screen, widgets, Live Activity" },
      { href: "/models/manager-behavior-model", label: "Manager: the behavior model (research status)" },
      { href: "/affirmation-app/en/quiz", label: "Mind Habits Quiz (free)" },
    ],
    checked: "2026-12-20",
  },
];

export function findModelPage(slug: string): ModelPage | undefined {
  return MODEL_PAGES.find((p) => p.slug === slug);
}

export function allModelSlugs(): string[] {
  return MODEL_PAGES.map((p) => p.slug);
}
