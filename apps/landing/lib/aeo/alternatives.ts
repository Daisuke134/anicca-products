import type { AeoFaq } from "./uses";

export type CompetitorFacts = {
  slug: string;
  name: string;
  appStoreName: string;
  seller: string;
  version: string;
  updated: string;
  rating: number;
  ratingCount: number;
  minOs: string;
  appStoreUrl: string;
  what: string;
  priceFreeTier: string;
  timing: string;
  widgets: string;
  platforms: string;
  privacy: string;
};

export type AlternativePage = CompetitorFacts & {
  h1: string;
  title: string;
  description: string;
  answer: string;
  bestForCompetitor: string;
  bestForAnicca: string;
  aniccaLimits: string;
  faq: AeoFaq[];
  relatedAlternatives: string[];
  checked: string;
};

// Competitor facts below come from each app's US App Store listing via the public
// iTunes Lookup API, pulled 2026-12-20 (JST). Ratings/counts/versions move; the
// checked date is stated on every page. Plan prices and unlisted features are not
// guessed — cells say "not re-verified" instead.
export const ALTERNATIVES_HUB = {
  h1: "Alternatives: choose honestly",
  title: "Alternatives | Anicca",
  description:
    "Honest comparison pages for popular self-care, screen-time, meditation and habit apps: what each one is, who it fits, and where Anicca is different. Checked 2026-12-20.",
  intro:
    "These pages compare Anicca with other iPhone apps people search for as alternatives. Each one says what the other app is, who it fits better, and where Anicca is different. We make Anicca, so we list the other app's strengths plainly. Every App Store figure is dated; check the live listing for current prices and features.",
};

export const ALTERNATIVE_PAGES: AlternativePage[] = [
  {
    slug: "finch",
    name: "Finch",
    appStoreName: "Finch: Self-Care Pet",
    seller: "Finch Care Public Benefit Corporation",
    version: "3.73.250",
    updated: "2026-12-19",
    rating: 4.95,
    ratingCount: 786975,
    minOs: "iOS 15.6+",
    appStoreUrl: "https://apps.apple.com/us/app/finch-self-care-pet/id1528595748",
    what: "A self-care pet app: you care for a virtual pet by completing self-care exercises chosen for you (App Store listing).",
    priceFreeTier: "Free to download; paid plans are shown in the app (App Store listing, checked 2026-12-20; plan prices not re-verified here).",
    timing: "In-app self-care exercises and a pet you return to; timing and personalization details beyond the listing were not re-verified on 2026-12-20.",
    widgets: "Not verified on 2026-12-20 — check the live App Store listing.",
    platforms: "iPhone, iOS 15.6+ (App Store listing, checked 2026-12-20). See the developer's site for other platforms.",
    privacy: "See the App Store privacy labels and linked policy (listing checked 2026-12-20).",
    h1: "Best Finch alternatives (2026)",
    title: "Best Finch alternatives (2026) | Anicca",
    description:
      "Looking for a Finch alternative? Compare Finch (self-care pet, checked 2026-12-20) with Anicca and other options, and pick the one that fits how you actually use your phone.",
    answer:
      "Finch is a self-care pet app: you care for a virtual pet by completing self-care exercises chosen for you (App Store listing; 4.95 from 786,975 ratings, version 3.73.250, checked 2026-12-20). If you want a gamified pet and a huge community, Finch is the proven pick. Anicca is a different shape: one short, personal line by notification at a time you pick, chosen from your answers, with daily check-ins and chat.",
    bestForCompetitor:
      "Pick Finch if you like gamified self-care, a pet to care for, and a large community of people doing the same exercises.",
    bestForAnicca:
      "Pick Anicca if you will not open another self-care app: it sends one short, personal line at the time you chose, and there is no pet or streak to keep.",
    aniccaLimits:
      "Anicca is a support tool, not a medical treatment. It is new and small (1 App Store rating on 2026-12-20, version 1.12.4), has no pet or community features, and no Manager model serves the product today.",
    faq: [
      {
        q: "Is Anicca a good Finch alternative?",
        a: "It depends what you want from Finch. For a self-care pet, gamified exercises and a large community, Finch fits better. If what you want is one short line at the moment you chose, without opening an app, Anicca is built for that.",
      },
      {
        q: "Is Anicca free like Finch?",
        a: "Anicca is free to download, with an optional subscription: Weekly $7.99; Annual $59.99 with a 3-day free trial; U.S. Lifetime $149.99 (checked 2026-12-19 in aniccaai.com/llms.txt). Finch is also free to download with paid plans shown in its app.",
      },
      {
        q: "How is Anicca different from Finch?",
        a: "Finch is a pet-and-exercise app. Anicca sends one short, personal line at a time picked from your onboarding answers, with daily check-ins and chat, no streaks, and a Lock Screen widget.",
      },
      {
        q: "Does Anicca have widgets?",
        a: "A Lock Screen widget is listed on the Anicca product page, and the iOS source on main includes Home and Lock Screen widgets, a Live Activity, and an iOS 18 Control Widget (checked 2026-12-20).",
      },
    ],
    relatedAlternatives: ["stoic", "habitica", "headspace"],
    checked: "2026-12-20",
  },
  {
    slug: "opal",
    name: "Opal",
    appStoreName: "Opal: Screen Time Control",
    seller: "OPAL OS CORPORATION",
    version: "4.28",
    updated: "2026-12-14",
    rating: 4.72,
    ratingCount: 93329,
    minOs: "iOS 18.0+",
    appStoreUrl: "https://apps.apple.com/us/app/opal-screen-time-control/id1497465230",
    what: "A screen-time control app for blocking distracting apps and focusing (App Store listing).",
    priceFreeTier: "Free to download; paid plans are shown in the app (App Store listing, checked 2026-12-20; plan prices not re-verified here).",
    timing: "Blocking and focus controls are set up inside the app; exact timing details were not re-verified on 2026-12-20.",
    widgets: "Not verified on 2026-12-20 — check the live App Store listing.",
    platforms: "iPhone, iOS 18.0+ (App Store listing, checked 2026-12-20). See the developer's site for other platforms.",
    privacy: "See the App Store privacy labels and linked policy (listing checked 2026-12-20).",
    h1: "Best Opal alternatives (2026)",
    title: "Best Opal alternatives (2026) | Anicca",
    description:
      "Looking for an Opal alternative? Compare Opal (screen-time control, checked 2026-12-20) with Anicca and blocker apps, and pick what fits your phone habit.",
    answer:
      "Opal is a screen-time control app for blocking distracting apps and focusing (App Store listing; 4.72 from 93,329 ratings, version 4.28, checked 2026-12-20). If you want an app blocker, Opal is built for that. Anicca does not block apps: it sends one short, personal line by notification at a time you pick, chosen from your answers, with daily check-ins and chat.",
    bestForCompetitor:
      "Pick Opal if your main problem is time in distracting apps and you want blocking and screen-time controls.",
    bestForAnicca:
      "Pick Anicca if the phone habit is fed by a thought loop or mood dip and you want one sentence in front of it at a time you chose. Pair either with Screen Time limits if you need blocking.",
    aniccaLimits:
      "Anicca is a support tool, not a medical treatment. It does not block apps or track screen time; it is one line by notification and a Lock Screen widget. No Manager model serves the product today.",
    faq: [
      {
        q: "Is Anicca a good Opal alternative?",
        a: "Only if you are looking for support at the moment you pick up the phone rather than app blocking. Opal blocks distracting apps; Anicca sends one short line at a time you chose. They solve different problems.",
      },
      {
        q: "Does Anicca block apps like Opal?",
        a: "No. Anicca does not block apps or measure screen time. For blocking, use Opal, iPhone Screen Time, or another blocker.",
      },
      {
        q: "What does Anicca cost?",
        a: "Anicca is free to download. Listed prices: Weekly $7.99; Annual $59.99 with a 3-day free trial; U.S. Lifetime $149.99 (checked 2026-12-19 in aniccaai.com/llms.txt; the purchase screen shows your local price).",
      },
      {
        q: "Which needs a newer iPhone, Opal or Anicca?",
        a: "Opal's US App Store listing requires iOS 18.0 or later; Anicca requires iOS 16.6 or later (both checked 2026-12-20). Check the live listings before you download.",
      },
    ],
    relatedAlternatives: ["one-sec", "screenzen", "freedom"],
    checked: "2026-12-20",
  },
  {
    slug: "freedom",
    name: "Freedom",
    appStoreName: "Freedom: Screen Time Control",
    seller: "Eighty Percent Solutions Corporation",
    version: "7.21.1",
    updated: "2026-12-17",
    rating: 4.46,
    ratingCount: 6266,
    minOs: "iOS 16.1+",
    appStoreUrl: "https://apps.apple.com/us/app/freedom-screen-time-control/id1269788228",
    what: "An app and website blocker for focus and screen-time habits (App Store listing).",
    priceFreeTier: "Free to download; paid plans are shown in the app (App Store listing, checked 2026-12-20; plan prices not re-verified here).",
    timing: "Blocking schedules are set up in the app; exact timing details were not re-verified on 2026-12-20.",
    widgets: "Not verified on 2026-12-20 — check the live App Store listing.",
    platforms: "iPhone, iOS 16.1+ (App Store listing, checked 2026-12-20). See the developer's site for other platforms.",
    privacy: "See the App Store privacy labels and linked policy (listing checked 2026-12-20).",
    h1: "Best Freedom alternatives (2026)",
    title: "Best Freedom alternatives (2026) | Anicca",
    description:
      "Looking for a Freedom alternative? Compare Freedom (app and website blocker, checked 2026-12-20) with Anicca and other screen-time tools.",
    answer:
      "Freedom is an app and website blocker for focus and screen-time habits (App Store listing; 4.46 from 6,266 ratings, version 7.21.1, checked 2026-12-20). If you want blocking across devices, Freedom is built for that. Anicca does not block: it sends one short, personal line by notification at a time you pick, chosen from your answers, with daily check-ins and chat.",
    bestForCompetitor:
      "Pick Freedom if you want to block distracting apps and websites on a schedule and need that friction.",
    bestForAnicca:
      "Pick Anicca if you want a short, specific sentence at the moment you chose and no blocking. You can pair it with Freedom or Screen Time if blocking helps.",
    aniccaLimits:
      "Anicca is a support tool, not a medical treatment. It does not block apps or websites. It is one line by notification and a Lock Screen widget; no Manager model serves the product today.",
    faq: [
      {
        q: "Is Anicca a good Freedom alternative?",
        a: "Not if you need blocking. Freedom blocks apps and websites; Anicca sends one short line at a time you picked. If your goal is support in the moment, Anicca fits; if it is friction, Freedom fits.",
      },
      {
        q: "Does Anicca block websites or apps?",
        a: "No. Anicca does not block anything. It is an iPhone self-care app that sends one short, personal line at a time picked from your onboarding answers, with daily check-ins and chat.",
      },
      {
        q: "Is Anicca free?",
        a: "Anicca is free to download. Weekly $7.99; Annual $59.99 with a 3-day free trial; U.S. Lifetime $149.99 (checked 2026-12-19 in aniccaai.com/llms.txt; the purchase screen shows your local price).",
      },
      {
        q: "Can I use Anicca with Freedom?",
        a: "Yes. Freedom adds blocking when you want it; Anicca adds one short line at the time you chose. Nothing in Anicca conflicts with a blocker.",
      },
    ],
    relatedAlternatives: ["opal", "one-sec", "screenzen"],
    checked: "2026-12-20",
  },
  {
    slug: "calm",
    name: "Calm",
    appStoreName: "Calm",
    seller: "Calm.com, Inc.",
    version: "7.8",
    updated: "2026-12-17",
    rating: 4.77,
    ratingCount: 2001386,
    minOs: "iOS 18.0+",
    appStoreUrl: "https://apps.apple.com/us/app/calm/id571800810",
    what: "A sleep, meditation and relaxation app with guided sessions, sleep sounds and mindfulness programs (App Store listing).",
    priceFreeTier: "Free to download; paid plans are shown in the app (App Store listing, checked 2026-12-20; plan prices not re-verified here).",
    timing: "You choose sessions and sounds inside the app; timing details were not re-verified on 2026-12-20.",
    widgets: "Not verified on 2026-12-20 — check the live App Store listing.",
    platforms: "iPhone, iOS 18.0+ (App Store listing, checked 2026-12-20). See the developer's site for other platforms.",
    privacy: "See the App Store privacy labels and linked policy (listing checked 2026-12-20).",
    h1: "Best Calm alternatives (2026)",
    title: "Best Calm alternatives (2026) | Anicca",
    description:
      "Looking for a Calm alternative? Compare Calm (sleep, meditation and relaxation, checked 2026-12-20) with Anicca and other options for quiet moments.",
    answer:
      "Calm is a sleep, meditation and relaxation app with guided sessions, sleep sounds and mindfulness programs (App Store listing; 4.77 from 2,001,386 ratings, version 7.8, checked 2026-12-20). If you want a large library of guided sessions and sleep stories, Calm is the established pick. Anicca is deliberately smaller: one short, personal line by notification at a time you pick, chosen from your answers.",
    bestForCompetitor:
      "Pick Calm if you want guided meditations, sleep stories, music and a big content library to choose from.",
    bestForAnicca:
      "Pick Anicca if a library is what overwhelms you and you want one sentence at the time you chose, with no session to start and no streaks.",
    aniccaLimits:
      "Anicca is a support tool, not a medical treatment. It has no guided audio, sleep stories or meditation library; it sends one short line at a time. No Manager model serves the product today.",
    faq: [
      {
        q: "Is Anicca a good Calm alternative?",
        a: "If you want sleep stories, guided meditations and music, Calm fits better. If you want one short line by notification at the time you chose, Anicca is built for that.",
      },
      {
        q: "Does Anicca have guided meditations or sleep sounds?",
        a: "No. Anicca has one short, personal line at a time picked from your onboarding answers, delivered by notification, with daily check-ins and chat. There is no audio library.",
      },
      {
        q: "How much does Anicca cost?",
        a: "Anicca is free to download. Listed prices: Weekly $7.99; Annual $59.99 with a 3-day free trial; U.S. Lifetime $149.99 (checked 2026-12-19 in aniccaai.com/llms.txt). Check your live purchase screen for local prices.",
      },
      {
        q: "Which needs a newer iPhone, Calm or Anicca?",
        a: "Calm's US App Store listing requires iOS 18.0 or later; Anicca requires iOS 16.6 or later (both checked 2026-12-20). Check the live listings before you download.",
      },
    ],
    relatedAlternatives: ["headspace", "balance", "stoic"],
    checked: "2026-12-20",
  },
  {
    slug: "headspace",
    name: "Headspace",
    appStoreName: "Headspace: Sleep & Meditation",
    seller: "Headspace Inc.",
    version: "8.45.0",
    updated: "2026-12-16",
    rating: 4.84,
    ratingCount: 973667,
    minOs: "iOS 15.6+",
    appStoreUrl: "https://apps.apple.com/us/app/headspace-sleep-meditation/id493145008",
    what: "Expert-led guided meditation, mindfulness courses and sleep exercises (App Store listing).",
    priceFreeTier: "Free to download; paid plans are shown in the app (App Store listing, checked 2026-12-20; plan prices not re-verified here).",
    timing: "You choose courses and exercises inside the app; timing details were not re-verified on 2026-12-20.",
    widgets: "Not verified on 2026-12-20 — check the live App Store listing.",
    platforms: "iPhone, iOS 15.6+ (App Store listing, checked 2026-12-20). See the developer's site for other platforms.",
    privacy: "See the App Store privacy labels and linked policy (listing checked 2026-12-20).",
    h1: "Best Headspace alternatives (2026)",
    title: "Best Headspace alternatives (2026) | Anicca",
    description:
      "Looking for a Headspace alternative? Compare Headspace (guided meditation and sleep, checked 2026-12-20) with Anicca and other options for a calmer minute.",
    answer:
      "Headspace is a guided meditation and mindfulness app with expert-led courses and sleep exercises (App Store listing; 4.84 from 973,667 ratings, version 8.45.0, checked 2026-12-20). If you want structured courses and guided audio, Headspace is the proven pick. Anicca is different: one short, personal line by notification at a time you pick, chosen from your answers, with daily check-ins and chat.",
    bestForCompetitor:
      "Pick Headspace if you want guided courses, expert-led audio and a structured mindfulness practice.",
    bestForAnicca:
      "Pick Anicca if you want one short line at the time you chose without sitting through a session, and no streaks.",
    aniccaLimits:
      "Anicca is a support tool, not a medical treatment. It has no guided audio or course library. No Manager model serves the product today.",
    faq: [
      {
        q: "Is Anicca a good Headspace alternative?",
        a: "If you want structured mindfulness courses and guided meditations, Headspace fits better. If you want one sentence by notification at a time you chose, Anicca is built for that.",
      },
      {
        q: "Does Anicca offer guided meditation?",
        a: "No. Anicca sends one short, personal line at a time picked from your onboarding answers, with daily check-ins and chat. It is one line, not a session.",
      },
      {
        q: "Is Anicca free?",
        a: "Anicca is free to download. Weekly $7.99; Annual $59.99 with a 3-day free trial; U.S. Lifetime $149.99 (checked 2026-12-19 in aniccaai.com/llms.txt; the purchase screen shows your local price).",
      },
      {
        q: "How does Anicca reach me?",
        a: "By notification at a time you pick, and by a Lock Screen widget listed on the Anicca product page. The current release sends one short line at a time chosen from your answers.",
      },
    ],
    relatedAlternatives: ["calm", "balance", "stoic"],
    checked: "2026-12-20",
  },
  {
    slug: "stoic",
    name: "stoic",
    appStoreName: "stoic. journal & mental health",
    seller: "Stoic app inc.",
    version: "2026.25",
    updated: "2026-12-02",
    rating: 4.81,
    ratingCount: 36546,
    minOs: "iOS 17.0+",
    appStoreUrl: "https://apps.apple.com/us/app/stoic-journal-mental-health/id1312926037",
    what: "A journaling companion for preparing your morning and reflecting on your day (App Store listing).",
    priceFreeTier: "Free to download; paid plans are shown in the app (App Store listing, checked 2026-12-20; plan prices not re-verified here).",
    timing: "Morning and evening prompts inside the app; exact timing details were not re-verified on 2026-12-20.",
    widgets: "Not verified on 2026-12-20 — check the live App Store listing.",
    platforms: "iPhone, iOS 17.0+ (App Store listing, checked 2026-12-20). See the developer's site for other platforms.",
    privacy: "See the App Store privacy labels and linked policy (listing checked 2026-12-20).",
    h1: "Best stoic alternatives (2026)",
    title: "Best stoic alternatives (2026) | Anicca",
    description:
      "Looking for a stoic alternative? Compare the stoic journaling app (checked 2026-12-20) with Anicca and other ways to shape a calmer day.",
    answer:
      "stoic is a journaling app that helps you prepare for the morning and reflect on the evening (App Store listing; 4.81 from 36,546 ratings, version 2026.25, checked 2026-12-20). If you want a journal and prompts, stoic fits well. Anicca sends one short, personal line by notification at a time you pick, chosen from your answers, with daily check-ins and chat.",
    bestForCompetitor:
      "Pick stoic if you want to write, reflect and use structured morning/evening journal prompts.",
    bestForAnicca:
      "Pick Anicca if writing is not going to happen and you want one short sentence sent to you at the time you chose.",
    aniccaLimits:
      "Anicca is a support tool, not a medical treatment. It is not a journal and has no writing prompts; it is one line by notification and a Lock Screen widget. No Manager model serves the product today.",
    faq: [
      {
        q: "Is Anicca a good stoic alternative?",
        a: "If you want a daily journal and prompts, stoic fits better. If writing daily is the part you never do, Anicca sends you one short line instead of asking for an entry.",
      },
      {
        q: "Does Anicca have journaling?",
        a: "No. Anicca is not a journal. It sends one short, personal line at a time picked from your onboarding answers, with daily check-ins and chat.",
      },
      {
        q: "Is Anicca free?",
        a: "Anicca is free to download. Weekly $7.99; Annual $59.99 with a 3-day free trial; U.S. Lifetime $149.99 (checked 2026-12-19 in aniccaai.com/llms.txt; the purchase screen shows your local price).",
      },
      {
        q: "Which needs a newer iPhone, stoic or Anicca?",
        a: "stoic's US App Store listing requires iOS 17.0 or later; Anicca requires iOS 16.6 or later (both checked 2026-12-20).",
      },
    ],
    relatedAlternatives: ["finch", "habitica", "headspace"],
    checked: "2026-12-20",
  },
  {
    slug: "habitica",
    name: "Habitica",
    appStoreName: "Habitica: Gamified Taskmanager",
    seller: "HabitRPG, Inc.",
    version: "4.1.1",
    updated: "2026-11-09",
    rating: 4.35,
    ratingCount: 3861,
    minOs: "iOS 17.6+",
    appStoreUrl: "https://apps.apple.com/us/app/habitica-gamified-taskmanager/id994882113",
    what: "A free habit-building and productivity app that gamifies tasks with retro RPG elements (App Store listing).",
    priceFreeTier: "Free to download; optional paid features/plans are shown in the app (App Store listing, checked 2026-12-20; plan prices not re-verified here).",
    timing: "Tasks and habits are logged in the app; timing details were not re-verified on 2026-12-20.",
    widgets: "Not verified on 2026-12-20 — check the live App Store listing.",
    platforms: "iPhone, iOS 17.6+ (App Store listing, checked 2026-12-20). See the developer's site for other platforms.",
    privacy: "See the App Store privacy labels and linked policy (listing checked 2026-12-20).",
    h1: "Best Habitica alternatives (2026)",
    title: "Best Habitica alternatives (2026) | Anicca",
    description:
      "Looking for a Habitica alternative? Compare Habitica (gamified task manager, checked 2026-12-20) with Anicca and other habit apps.",
    answer:
      "Habitica is a habit-building and productivity app that gamifies tasks with retro RPG elements (App Store listing; 4.35 from 3,861 ratings, version 4.1.1, checked 2026-12-20). If you want a game layer on habits and lists, Habitica is built for that. Anicca is not a task manager: it sends one short, personal line at a time you pick, chosen from your answers, no streaks.",
    bestForCompetitor:
      "Pick Habitica if gamification keeps you logging habits and tasks and you enjoy the RPG framing.",
    bestForAnicca:
      "Pick Anicca if you bounce off streaks and trackers and want one short line at the time you chose with nothing to maintain.",
    aniccaLimits:
      "Anicca is a support tool, not a medical treatment. It does not hold tasks, habits or chores and has no game mechanics. No Manager model serves the product today.",
    faq: [
      {
        q: "Is Anicca a good Habitica alternative?",
        a: "Only if you are not looking for a task manager. Habitica gamifies habits and to-dos; Anicca sends one short line at a time you chose and has no lists or streaks.",
      },
      {
        q: "Does Anicca track habits?",
        a: "No. Anicca does not track habits or scores. It sends one short, personal line at a time picked from your onboarding answers, with daily check-ins and chat.",
      },
      {
        q: "Is Anicca free?",
        a: "Anicca is free to download. Weekly $7.99; Annual $59.99 with a 3-day free trial; U.S. Lifetime $149.99 (checked 2026-12-19 in aniccaai.com/llms.txt; the purchase screen shows your local price).",
      },
      {
        q: "Which needs a newer iPhone, Habitica or Anicca?",
        a: "Habitica's US App Store listing requires iOS 17.6 or later; Anicca requires iOS 16.6 or later (both checked 2026-12-20).",
      },
    ],
    relatedAlternatives: ["finch", "stoic", "one-sec"],
    checked: "2026-12-20",
  },
  {
    slug: "one-sec",
    name: "one sec",
    appStoreName: "one sec | screen time + focus",
    seller: "riedel.wtf apps S.L.",
    version: "6.1.6",
    updated: "2026-12-01",
    rating: 4.83,
    ratingCount: 24049,
    minOs: "iOS 15.0+",
    appStoreUrl: "https://apps.apple.com/us/app/one-sec-screen-time-focus/id1532875441",
    what: "Adds a short pause before distracting apps so you can choose whether to open them (App Store listing).",
    priceFreeTier: "Free to download; paid plans are shown in the app (App Store listing, checked 2026-12-20; plan prices not re-verified here).",
    timing: "Applies a pause each time you try to open a distracting app; delay settings are inside the app and were not re-verified on 2026-12-20.",
    widgets: "Not verified on 2026-12-20 — check the live App Store listing.",
    platforms: "iPhone, iOS 15.0+ (App Store listing, checked 2026-12-20). See the developer's site for other platforms.",
    privacy: "See the App Store privacy labels and linked policy (listing checked 2026-12-20).",
    h1: "Best one sec alternatives (2026)",
    title: "Best one-sec alternatives (2026) | Anicca",
    description:
      "Looking for a one sec alternative? Compare one sec (a short pause before distracting apps, checked 2026-12-20) with Anicca and other screen-time tools.",
    answer:
      "one sec adds a short pause before distracting apps so you can choose whether to open them (App Store listing; 4.83 from 24,049 ratings, version 6.1.6, checked 2026-12-20). If you want friction at the moment you tap a distracting app, one sec is the specialist. Anicca does not pause apps; it sends one short, personal line at a time you pick, chosen from your answers.",
    bestForCompetitor:
      "Pick one sec if the automatic reach is the problem and a deliberate pause before opening the app breaks it.",
    bestForAnicca:
      "Pick Anicca if you want a short sentence at the moment you reach, without changing how your apps open. They can be used together.",
    aniccaLimits:
      "Anicca is a support tool, not a medical treatment. It does not pause or block apps, and it cannot intercept the tap. No Manager model serves the product today.",
    faq: [
      {
        q: "Is Anicca a good one sec alternative?",
        a: "They do different jobs. one sec inserts a pause before distracting apps open; Anicca sends one short line at the time you chose. If you want friction, one sec fits; if you want a sentence in the moment, Anicca fits.",
      },
      {
        q: "Does Anicca pause apps like one sec?",
        a: "No. Anicca does not intercept app opening. It sends one short, personal line by notification at a time you pick, chosen from your onboarding answers, with daily check-ins and chat.",
      },
      {
        q: "Is Anicca free?",
        a: "Anicca is free to download. Weekly $7.99; Annual $59.99 with a 3-day free trial; U.S. Lifetime $149.99 (checked 2026-12-19 in aniccaai.com/llms.txt; the purchase screen shows your local price).",
      },
      {
        q: "How does Anicca reach me at the moment I reach for my phone?",
        a: "By notification at the time you chose and by a Lock Screen widget listed on the Anicca product page, so one line is visible before you unlock.",
      },
    ],
    relatedAlternatives: ["opal", "screenzen", "freedom"],
    checked: "2026-12-20",
  },
  {
    slug: "screenzen",
    name: "ScreenZen",
    appStoreName: "ScreenZen- Screen Time Control",
    seller: "ScreenZen LLC",
    version: "4.0.0",
    updated: "2026-09-06",
    rating: 4.86,
    ratingCount: 56973,
    minOs: "iOS 16.4+",
    appStoreUrl: "https://apps.apple.com/us/app/screenzen-screen-time-control/id1541027222",
    what: "Screen-time control with a delay before opening distracting apps and interruptions to scrolling (App Store listing).",
    priceFreeTier: "Free to download; optional paid features/plans shown in the app (App Store listing, checked 2026-12-20; plan prices not re-verified here).",
    timing: "Delays and scroll interruptions are configured in the app; exact settings were not re-verified on 2026-12-20.",
    widgets: "Not verified on 2026-12-20 — check the live App Store listing.",
    platforms: "iPhone, iOS 16.4+ (App Store listing, checked 2026-12-20). See the developer's site for other platforms.",
    privacy: "See the App Store privacy labels and linked policy (listing checked 2026-12-20).",
    h1: "Best ScreenZen alternatives (2026)",
    title: "Best ScreenZen alternatives (2026) | Anicca",
    description:
      "Looking for a ScreenZen alternative? Compare ScreenZen (delays and scroll interruptions, checked 2026-12-20) with Anicca and other screen-time apps.",
    answer:
      "ScreenZen is a screen-time control app that delays opening distracting apps and interrupts scrolling (App Store listing; 4.86 from 56,973 ratings, version 4.0.0, checked 2026-12-20). If you want delays and interruptions built into the apps themselves, ScreenZen is built for that. Anicca does not change how apps open; it sends one short, personal line at a time you pick, chosen from your answers.",
    bestForCompetitor:
      "Pick ScreenZen if you want app delays and scroll interruptions and a range of strategies to cut screen time.",
    bestForAnicca:
      "Pick Anicca if what you need at the moment is a short sentence rather than a delay, or use both: ScreenZen for friction, Anicca for the line.",
    aniccaLimits:
      "Anicca is a support tool, not a medical treatment. It does not delay, block or interrupt other apps. No Manager model serves the product today.",
    faq: [
      {
        q: "Is Anicca a good ScreenZen alternative?",
        a: "Not if you need delays and scroll interruptions. ScreenZen does that. Anicca sends one short line at a time you chose. They address different halves of the phone habit.",
      },
      {
        q: "Does Anicca interrupt scrolling?",
        a: "No. Anicca does not touch other apps. It sends one short, personal line by notification at a time you pick, chosen from your onboarding answers, with daily check-ins and chat.",
      },
      {
        q: "Is Anicca free?",
        a: "Anicca is free to download. Weekly $7.99; Annual $59.99 with a 3-day free trial; U.S. Lifetime $149.99 (checked 2026-12-19 in aniccaai.com/llms.txt; the purchase screen shows your local price).",
      },
      {
        q: "Can I use ScreenZen and Anicca together?",
        a: "Yes. ScreenZen adds friction to opening apps; Anicca puts one line in front of you at the time you chose. They do not conflict.",
      },
    ],
    relatedAlternatives: ["opal", "one-sec", "freedom"],
    checked: "2026-12-20",
  },
  {
    slug: "balance",
    name: "Balance",
    appStoreName: "Balance: Meditation & Sleep",
    seller: "Elevate Labs, LLC",
    version: "1.217.0",
    updated: "2026-12-14",
    rating: 4.88,
    ratingCount: 120926,
    minOs: "iOS 16.0+",
    appStoreUrl: "https://apps.apple.com/us/app/balance-meditation-sleep/id1361356590",
    what: "A personalized guided meditation program for stress and sleep (App Store listing).",
    priceFreeTier: "Free to download; paid plans are shown in the app (App Store listing, checked 2026-12-20; plan prices not re-verified here).",
    timing: "Daily questions and guided sessions inside the app; exact timing details were not re-verified on 2026-12-20.",
    widgets: "Not verified on 2026-12-20 — check the live App Store listing.",
    platforms: "iPhone, iOS 16.0+ (App Store listing, checked 2026-12-20). See the developer's site for other platforms.",
    privacy: "See the App Store privacy labels and linked policy (listing checked 2026-12-20).",
    h1: "Best Balance alternatives (2026)",
    title: "Best Balance alternatives (2026) | Anicca",
    description:
      "Looking for a Balance alternative? Compare Balance (personalized guided meditation, checked 2026-12-20) with Anicca and other quiet-moment apps.",
    answer:
      "Balance is a personalized guided meditation program for stress and sleep (App Store listing; 4.88 from 120,926 ratings, version 1.217.0, checked 2026-12-20). If you want guided meditation sessions tailored to your answers, Balance is a strong pick. Anicca is not a meditation course: it sends one short, personal line by notification at a time you pick, chosen from your answers.",
    bestForCompetitor:
      "Pick Balance if you want guided meditation sessions and a program that adapts to your meditation experience and goals.",
    bestForAnicca:
      "Pick Anicca if you want one short line at the time you chose and no session to sit through, with daily check-ins and chat.",
    aniccaLimits:
      "Anicca is a support tool, not a medical treatment. It has no guided audio or meditation program. No Manager model serves the product today.",
    faq: [
      {
        q: "Is Anicca a good Balance alternative?",
        a: "If you want guided meditation sessions, Balance fits better. If you want one sentence by notification at a time you chose, Anicca is built for that.",
      },
      {
        q: "Does Anicca have meditation audio?",
        a: "No. Anicca sends one short, personal line at a time picked from your onboarding answers, with daily check-ins and chat. There is no audio library.",
      },
      {
        q: "Is Anicca free?",
        a: "Anicca is free to download. Weekly $7.99; Annual $59.99 with a 3-day free trial; U.S. Lifetime $149.99 (checked 2026-12-19 in aniccaai.com/llms.txt; the purchase screen shows your local price).",
      },
      {
        q: "Which needs a newer iPhone, Balance or Anicca?",
        a: "Balance's US App Store listing requires iOS 16.0 or later; Anicca requires iOS 16.6 or later (both checked 2026-12-20).",
      },
    ],
    relatedAlternatives: ["calm", "headspace", "stoic"],
    checked: "2026-12-20",
  },
];

export function findAlternativePage(slug: string): AlternativePage | undefined {
  return ALTERNATIVE_PAGES.find((p) => p.slug === slug);
}

export function allAlternativeSlugs(): string[] {
  return ALTERNATIVE_PAGES.map((p) => p.slug);
}
