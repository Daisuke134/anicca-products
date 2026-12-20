import { ANICCA_FACTS } from "./facts";

export type AeoFaq = { q: string; a: string };
export type AeoLink = { href: string; label: string };

export type UsePage = {
  slug: string;
  h1: string;
  title: string;
  description: string;
  answer: string;
  moment: string[];
  steps: string[];
  limits: string;
  faq: AeoFaq[];
  relatedUses: string[];
  relatedGuides: AeoLink[];
  checked: string;
};

export const USES_HUB = {
  h1: "Use cases: what Anicca is for",
  title: "Use cases | Anicca",
  description:
    "What people ask for when a thought loops or the phone takes over: short, practical use-case pages for Anicca, the iPhone self-care app. Support tool, not medical treatment.",
  intro:
    "Each page below starts with the moment you are in, then says plainly what Anicca does at that moment and what it does not do. Anicca sends one short, personal line at a time that you pick, chosen from your answers, with daily check-ins and chat. It is a support tool, not a medical treatment, and no Manager model serves the product today.",
};

export const USE_PAGES: UsePage[] = [
  {
    slug: "stop-doomscrolling",
    h1: "How to stop doomscrolling at night",
    title: "How to stop doomscrolling at night | Anicca",
    description:
      "A practical way to interrupt nighttime doomscrolling on iPhone: notice the reach, put one sentence in its place, and let a timed line break the loop. Support tool, not medical treatment.",
    answer:
      "The loop breaks at the reach, not at the scroll: your thumb opens the feed before you decide to. One useful move is to put a short, specific sentence into the moment between the reach and the open, and have it arrive on your Lock Screen instead of another feed.",
    moment: [
      "Sends one short line by notification at a time you pick, for the topic you chose at onboarding (overthinking, anxiety, self-criticism and so on).",
      "Keeps one line of your choosing on a Lock Screen widget, so picking up the phone shows that sentence before you unlock.",
      "Offers daily check-ins and chat, and nothing to scroll: there is no feed inside Anicca.",
    ],
    steps: [
      "Download Anicca free on the App Store and answer the short onboarding questions.",
      "Pick the topic that fits your night (for example overthinking or anxiety) and choose when the line should arrive.",
      "Allow notifications and add the Lock Screen widget so the first thing you see is one line, not a feed.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. If phone use is wrecking your sleep or mood for weeks, talk to a clinician. iPhone Screen Time limits do more for the habit itself; Anicca is the sentence at the moment you reach.",
    faq: [
      {
        q: "What actually helps stop doomscrolling at night?",
        a: "Interrupt the reach before the open. Pieces that work together: charge the phone outside the bedroom, set an iPhone Screen Time limit for the app, and replace the first minute of scrolling with one sentence you chose earlier. Anicca puts that sentence on your Lock Screen or sends it by notification.",
      },
      {
        q: "Is Anicca a screen-time blocker?",
        a: "No. Anicca does not block apps or track screen time. It sends one short, personal line at a time picked from your onboarding answers, with daily check-ins and chat. For blocking, use iPhone Screen Time or a dedicated blocker app.",
      },
      {
        q: "How is Anicca different from a meditation app for sleep?",
        a: "Meditation apps ask you to do a session. Anicca sends one short line at the time you picked, with no streaks and nothing you have to open. If you want guided audio or sleep stories, a meditation app fits better.",
      },
      {
        q: "Is Anicca free?",
        a: `Anicca is free to download. ${ANICCA_FACTS.price}`,
      },
    ],
    relatedUses: ["phone-addiction-interrupt", "overthinking-at-night", "anxiety-spiral-interrupt"],
    relatedGuides: [
      { href: "/affirmation-app/a/affirmations-for-overthinking-at-night", label: "Affirmations for overthinking at night" },
      { href: "/affirmation-app", label: "Anicca: the iPhone app" },
    ],
    checked: "2026-12-20",
  },
  {
    slug: "overthinking-at-night",
    h1: "How to stop overthinking at night",
    title: "How to stop overthinking at night | Anicca",
    description:
      "Night overthinking is the mind rehearsing the day on repeat. Give the loop one small place to land with one short line chosen before bedtime. Anicca on iPhone; support tool, not medical treatment.",
    answer:
      "At night the mind has fewer things to do, so it rehearses the day on repeat. The aim is not to force silence; it is to give the loop one small place to land, a single sentence chosen before the spiral starts, and to end the day on your terms.",
    moment: [
      "Sends one short line by notification at a time you choose, including at night, for the topic you picked at onboarding.",
      "Keeps one line on a Lock Screen widget so the phone shows your sentence the next time you glance at it.",
      "Lets you check in daily and talk in chat, so the app has your answers to work from rather than a generic feed.",
    ],
    steps: [
      "Download Anicca free on the App Store and answer the short onboarding questions.",
      "Choose the topic that fits your nights (overthinking, anxiety, rumination) and a time before bed.",
      "Allow notifications, and add the Lock Screen widget for a line that stays in view.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. Persistent insomnia or low mood deserves professional care. Anicca is not an alarm or a sleep tracker; it is one line at the moment the loop starts.",
    faq: [
      {
        q: "Why is overthinking worse at night?",
        a: "With fewer distractions, attention turns inward and the mind replays conversations and rehearses tomorrow. That is normal, but it can turn into a loop. A short, specific sentence and a consistent wind-down routine help the loop land somewhere.",
      },
      {
        q: "Can an app stop overthinking?",
        a: "No app stops thoughts, and Anicca does not claim to. It can put one short, believable line in front of you at the time you chose, so the spiral meets a sentence instead of another round of analysis. For persistent anxiety, talk to a clinician.",
      },
      {
        q: "How does Anicca help at night?",
        a: "The current App Store release sends one short, personal line at a time that you pick, chosen from your onboarding answers, with daily check-ins and chat. A Lock Screen widget keeps a line in view. Simulation-driven choice is what comes next; no Manager model serves the product today.",
      },
      {
        q: "Is Anicca free?",
        a: `Anicca is free to download. ${ANICCA_FACTS.price}`,
      },
    ],
    relatedUses: ["rumination-interrupt", "anxiety-spiral-interrupt", "stop-doomscrolling"],
    relatedGuides: [
      { href: "/affirmation-app/a/affirmations-for-overthinking-at-night", label: "Affirmations for overthinking at night" },
      { href: "/affirmation-app/a/affirmations-for-overthinking", label: "Affirmations for overthinking" },
    ],
    checked: "2026-12-20",
  },
  {
    slug: "anxiety-spiral-interrupt",
    h1: "How to stop an anxiety spiral in the moment",
    title: "How to stop an anxiety spiral in the moment | Anicca",
    description:
      "An anxiety spiral has a first turn. A short, specific sentence and a slow breath can interrupt it before the worry loops. Anicca on iPhone; support tool, not medical treatment or diagnosis.",
    answer:
      "An anxiety spiral feels like it arrives all at once, but it has a first turn: a thought you start answering with more worry. In that moment, a short, specific sentence and a slow breath can interrupt the answering before it becomes a loop. You do not need to solve the worry to break the spiral.",
    moment: [
      "Sends one short line by notification at a time you chose, for the topic you picked (for example anxiety or overthinking).",
      "Keeps one line on a Lock Screen widget, so the sentence is there the moment you pick up the phone.",
      "Lets you check in and talk in chat about how the moment went; no streaks and no score.",
    ],
    steps: [
      "Download Anicca free on the App Store and answer the short onboarding questions.",
      "Pick anxiety or the topic closest to your spiral and choose a time when it usually hits.",
      "Allow notifications and add the Lock Screen widget, so one line is there before you unlock.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment and not a diagnosis. Anxiety disorders are treatable: talk to a clinician or therapist. If you are in immediate danger, contact your local emergency services.",
    faq: [
      {
        q: "How do I stop an anxiety spiral fast?",
        a: "Interrupt the answering: name it (\"this is a spiral\"), take one slow breath out, and put one concrete sentence in front of the next thought. Repeat if needed. Anicca can deliver that sentence at a time you chose.",
      },
      {
        q: "Does Anicca treat anxiety?",
        a: "No. Anicca is a support tool, not a medical treatment, and it does not diagnose anything. It sends one short, personal line at a time chosen from your answers, with daily check-ins and chat. Treatment decisions belong with a qualified clinician.",
      },
      {
        q: "How is Anicca different from a meditation app for anxiety?",
        a: "Meditation apps usually ask you to sit and do a session. Anicca is smaller: one line by notification at the time you picked, no session to start and no streaks.",
      },
      {
        q: "Is a tool like Anicca enough on its own?",
        a: "For everyday tense moments it can help as one piece alongside sleep, movement, people you trust and professional care. If anxiety is taking over your life, do not rely on an app alone.",
      },
    ],
    relatedUses: ["overthinking-at-night", "rumination-interrupt", "stress-at-work-reset"],
    relatedGuides: [
      { href: "/affirmation-app/a/affirmations-for-anxiety", label: "Affirmations for anxiety" },
      { href: "/affirmation-app/a/do-affirmations-help-anxiety", label: "Do affirmations help anxiety?" },
    ],
    checked: "2026-12-20",
  },
  {
    slug: "phone-addiction-interrupt",
    h1: "Phone addiction help: interrupt the reach for your phone",
    title: "Phone addiction help: interrupt the reach for your phone | Anicca",
    description:
      "Checking your phone happens before the decision to check it. A small delay, a line you chose earlier and one friction point can interrupt the reach. Anicca on iPhone; support tool, not medical treatment.",
    answer:
      "Checking your phone happens before the decision to check it. The useful fix sits at that moment: a small delay, a line you chose earlier, and one friction point. An app cannot rewire the habit alone, but it can stand where the reach happens.",
    moment: [
      "Sends one short line by notification at the time you picked, chosen from your onboarding answers.",
      "Keeps one line on a Lock Screen widget, so the phone's first screen is your sentence rather than a feed.",
      "Offers daily check-ins and chat; inside Anicca there is no infinite scroll to fall into.",
    ],
    steps: [
      "Download Anicca free on the App Store and answer the short onboarding questions.",
      "Pick the topic that fits your phone habit (phone use, procrastination, focus) and choose a time you usually reach.",
      "Allow notifications and add the Lock Screen widget; pair it with an iPhone Screen Time limit for the apps that pull you in.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. It does not block apps or measure screen time. If phone use is damaging sleep, work or relationships, combine practical friction (Screen Time, charging the phone elsewhere) with professional help if it feels out of control.",
    faq: [
      {
        q: "Is Anicca a phone addiction app?",
        a: "Not in the blocking sense. Anicca does not block apps or track screen time. It sends one short, personal line at a time picked from your onboarding answers, with daily check-ins and chat. For blocking, use iPhone Screen Time or a blocker app.",
      },
      {
        q: "How do I stop checking my phone constantly?",
        a: "Add friction before the reach: turn off non-essential notifications, move the app off the first screen, set a Screen Time limit, and decide what you will do in the first minute instead. Anicca can put a sentence there at a time you choose.",
      },
      {
        q: "Does Anicca block apps?",
        a: "No. Anicca is a self-care app that sends one short line at a time. For blocking websites and apps, look at iPhone Screen Time or a dedicated blocker.",
      },
      {
        q: "Is Anicca free?",
        a: `Anicca is free to download. ${ANICCA_FACTS.price}`,
      },
    ],
    relatedUses: ["stop-doomscrolling", "adhd-focus-nudge", "procrastination-nudge"],
    relatedGuides: [{ href: "/affirmation-app", label: "Anicca: the iPhone app" }],
    checked: "2026-12-20",
  },
  {
    slug: "proactive-habit-coaching",
    h1: "Proactive habit coaching on your iPhone",
    title: "Proactive habit coaching on your iPhone | Anicca",
    description:
      "A habit coach that only answers when you open it competes with the habit you want to change. Anicca sends one short, personal line at a time you picked. Support tool, not medical treatment.",
    answer:
      "A habit coach that only answers when you open it competes with the habit you are trying to change. Proactive means the nudge arrives first: one short, personal line at a time you picked, chosen from what you told the app. Anicca is deliberately small: a nudge and a check-in, not a dashboard.",
    moment: [
      "Sends one short line by notification at the time you chose, chosen from your onboarding answers.",
      "Keeps a daily check-in and chat so you can say how it went without a score or a streak to maintain.",
      "Keeps one line on a Lock Screen widget so the reminder is visible when you pick up the phone.",
    ],
    steps: [
      "Download Anicca free on the App Store and answer the short onboarding questions.",
      "Name the change you want (for example a morning start, less phone time, a calmer evening) and pick the time the nudge should land.",
      "Allow notifications and add the Lock Screen widget to keep the line in view.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. It does not use a live human coach, and the current App Store release does not have a Manager model choosing the line: it picks a short line from your answers, and simulation-driven choice is what comes next.",
    faq: [
      {
        q: "What is proactive habit coaching?",
        a: "It means the nudge comes to you at a time you chose instead of waiting for you to open an app. Anicca sends one short, personal line by notification, chosen from your onboarding answers, with daily check-ins and chat.",
      },
      {
        q: "Does Anicca use a habit model to choose the line?",
        a: "Not in the current App Store release. Today the app picks a short line from your answers. Manager, the behavior model, is research in progress, and no Manager model serves the product today. Simulation-driven choice is what comes next.",
      },
      {
        q: "What makes Anicca different from a habit tracker?",
        a: "A tracker asks you to log and score. Anicca sends one short line at a time you chose and has no streaks. If you want charts and streaks, a habit tracker fits better.",
      },
      {
        q: "Is Anicca free?",
        a: `Anicca is free to download. ${ANICCA_FACTS.price}`,
      },
    ],
    relatedUses: ["procrastination-nudge", "adhd-focus-nudge", "morning-anxiety"],
    relatedGuides: [
      { href: "/how-it-works", label: "How Anicca works" },
      { href: "/affirmation-app", label: "Anicca: the iPhone app" },
    ],
    checked: "2026-12-20",
  },
  {
    slug: "adhd-focus-nudge",
    h1: "ADHD focus reminder: gentle nudges on iPhone",
    title: "ADHD focus reminder: gentle nudges on iPhone | Anicca",
    description:
      "A focus reminder has to survive the moment it is needed: short, on screen, no setup. Anicca sends one short line by notification and keeps a line on your Lock Screen. Support tool, not diagnosis or treatment.",
    answer:
      "A focus reminder has to survive the moment it is needed: short, on screen, no setup. Anicca sends one short line by notification at a time you picked and keeps one line on your Lock Screen. It is a support tool: not a diagnosis, treatment, or medical device.",
    moment: [
      "Sends one short line by notification at the time you chose, chosen from your onboarding answers.",
      "Keeps one line on a Lock Screen widget so the reminder is visible before you unlock the phone.",
      "Offers daily check-ins and chat, and no streaks or scores to guilt you when a day goes sideways.",
    ],
    steps: [
      "Download Anicca free on the App Store and answer the short onboarding questions.",
      "Pick focus, procrastination or phone use and choose the time your day usually slips.",
      "Allow notifications and add the Lock Screen widget so one line stays in view.",
    ],
    limits:
      "Anicca is not a medical treatment and does not diagnose ADHD. For assessment or medication, see a qualified clinician. iPhone Focus modes and Screen Time add tasks-level help; Anicca is one short line at the moment you chose.",
    faq: [
      {
        q: "Is there an ADHD focus reminder app for iPhone?",
        a: "Anicca sends one short line by notification at a time you pick and keeps a Lock Screen widget line in view. It is a support tool for the moment focus slips, not an ADHD treatment or diagnosis.",
      },
      {
        q: "Does Anicca treat ADHD?",
        a: "No. Anicca is a self-care support tool, not a medical treatment and not a diagnosis. ADHD assessment and treatment belong with a qualified clinician.",
      },
      {
        q: "What does the reminder look like?",
        a: "One short card, chosen from your onboarding answers, delivered by notification at the time you picked. There is no dashboard and no streak to maintain.",
      },
      {
        q: "Is Anicca free?",
        a: `Anicca is free to download. ${ANICCA_FACTS.price}`,
      },
    ],
    relatedUses: ["procrastination-nudge", "phone-addiction-interrupt", "stress-at-work-reset"],
    relatedGuides: [{ href: "/affirmation-app", label: "Anicca: the iPhone app" }],
    checked: "2026-12-20",
  },
  {
    slug: "rumination-interrupt",
    h1: "How to stop ruminating",
    title: "How to stop ruminating | Anicca",
    description:
      "Rumination is the same thought turned over again. Name it, leave it unanswered for one minute, and give the mind one line to hold instead of another round. Anicca on iPhone; support tool, not medical treatment.",
    answer:
      "Rumination is the same thought turned over again, often about what you said or what might happen. It feels like problem-solving but produces no decision. A way out is to name it and give the mind one line to hold instead of another round.",
    moment: [
      "Sends one short line by notification at a time you chose, for the topic you picked at onboarding.",
      "Keeps one line on a Lock Screen widget, so the sentence is there the next time you glance at your phone.",
      "Lets you check in daily and talk in chat, with no streaks and no score.",
    ],
    steps: [
      "Download Anicca free on the App Store and answer the short onboarding questions.",
      "Pick rumination, overthinking or anxiety and choose a time when the loop usually starts.",
      "Allow notifications and add the Lock Screen widget so a line is in view before you unlock.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. If rumination is tied to depression, anxiety or OCD, talk to a clinician. Anicca is one line at a moment, not a therapy session.",
    faq: [
      {
        q: "What is the difference between rumination and overthinking?",
        a: "Rumination usually circles the past (what happened, what I said). Overthinking often runs ahead to the future (what might happen). Both are loops you answer with more thought. The same interruption can help either.",
      },
      {
        q: "How do I break a rumination loop?",
        a: "Name it as rumination, decide not to answer the thought for a minute, and put one concrete sentence in its place. Change the scene if you can. Anicca can deliver that sentence at a time you chose.",
      },
      {
        q: "How does Anicca help with rumination?",
        a: "The current App Store release sends one short, personal line at a time picked from your onboarding answers, with daily check-ins and chat. It is one sentence, not a feed. Simulation-driven choice is what comes next; no Manager model serves the product today.",
      },
      {
        q: "When is rumination a sign to get help?",
        a: "If it takes up hours a day, wrecks sleep, or comes with hopelessness or intrusive thoughts, speak to a clinician. An app can sit alongside care; it is not a substitute.",
      },
    ],
    relatedUses: ["overthinking-at-night", "anxiety-spiral-interrupt", "self-criticism-interrupt"],
    relatedGuides: [
      { href: "/affirmation-app/a/affirmations-for-overthinking", label: "Affirmations for overthinking" },
      { href: "/affirmation-app/a/affirmations-for-ocd", label: "Affirmations for OCD" },
    ],
    checked: "2026-12-20",
  },
  {
    slug: "procrastination-nudge",
    h1: "How to stop procrastinating",
    title: "How to stop procrastinating | Anicca",
    description:
      "Procrastination is usually about the size of the first step. Shrink the step, put a time to it, and let one short nudge land when you said you would start. Anicca on iPhone; support tool, not medical treatment.",
    answer:
      "Procrastination is usually about the size of the first step, not laziness. Shrink the step and put a time to it. A single nudge at the moment you said you would start can be enough to begin before avoidance sets in.",
    moment: [
      "Sends one short line by notification at the time you chose, chosen from your onboarding answers.",
      "Keeps one line on a Lock Screen widget so the nudge is in view when you pick up the phone.",
      "Offers daily check-ins and chat with no streaks; missing a day costs nothing.",
    ],
    steps: [
      "Download Anicca free on the App Store and answer the short onboarding questions.",
      "Name the task you keep putting off and pick the time you want to start.",
      "Allow notifications and add the Lock Screen widget so the nudge meets you at that time.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. It is not a task manager and does not schedule your work. For deadlines and lists, pair it with your calendar or a to-do app.",
    faq: [
      {
        q: "How do I stop procrastinating right now?",
        a: "Make the first step small enough to start in two minutes, give it a specific time, and remove one source of friction (close the tab, put the phone face down). Anicca can send one short line at the time you chose.",
      },
      {
        q: "Is Anicca a task manager?",
        a: "No. Anicca does not hold tasks or deadlines. It sends one short, personal line at a time picked from your onboarding answers, with daily check-ins and chat.",
      },
      {
        q: "How is a nudge different from a reminder?",
        a: "A reminder says what to do. A nudge is one short sentence chosen to meet the moment, delivered at a time you picked. In Anicca it is one line, not a list.",
      },
      {
        q: "Is Anicca free?",
        a: `Anicca is free to download. ${ANICCA_FACTS.price}`,
      },
    ],
    relatedUses: ["adhd-focus-nudge", "phone-addiction-interrupt", "stress-at-work-reset"],
    relatedGuides: [
      { href: "/affirmation-app/a/affirmations-for-procrastination", label: "Affirmations for procrastination" },
      { href: "/affirmation-app/a/affirmations-for-motivation-when-tired", label: "Affirmations for motivation when tired" },
    ],
    checked: "2026-12-20",
  },
  {
    slug: "morning-anxiety",
    h1: "Morning anxiety: a short routine before you check your phone",
    title: "Morning anxiety routine for iPhone | Anicca",
    description:
      "Morning anxiety often spikes in the first minute after waking. Give that minute a small routine: one slow breath, one short line chosen for mornings, then the phone. Anicca on iPhone; support tool, not medical treatment.",
    answer:
      "Morning anxiety often spikes in the first minute after waking, before the day's demands have a shape. Give that minute a small routine: one slow breath, one short line you chose for mornings, and only then the phone.",
    moment: [
      "Sends one short line by notification at a time you pick in the morning, chosen from your onboarding answers.",
      "Keeps one line on a Lock Screen widget so the sentence is there before you unlock and open anything else.",
      "Offers daily check-ins and chat, with no streaks and nothing to catch up on when you miss a day.",
    ],
    steps: [
      "Download Anicca free on the App Store and answer the short onboarding questions.",
      "Pick morning anxiety or a topic close to it and choose a time just after you wake.",
      "Allow notifications and add the Lock Screen widget so the first line is waiting on your Lock Screen.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. If morning dread comes with hopelessness, panic or weeks of lost sleep, talk to a clinician. This page is a routine for one minute, not a cure.",
    faq: [
      {
        q: "Why do I wake up with anxiety?",
        a: "Cortisol rises in the first hour after waking and the day's open loops arrive all at once. It is common and uncomfortable. A small, fixed routine in that minute can give the morning a shape.",
      },
      {
        q: "What is a simple morning routine for anxiety?",
        a: "Wake, one slow breath out, read one sentence you chose the night before, and only then pick up the phone. Keep it short enough that you will do it on a bad day.",
      },
      {
        q: "How does Anicca fit a morning routine?",
        a: "The current App Store release sends one short, personal line at a time picked from your onboarding answers; you choose when it arrives, and a Lock Screen widget keeps one line in view. It is one sentence, not a session.",
      },
      {
        q: "Is morning anxiety normal?",
        a: "Occasional morning anxiety is common. If it is frequent, intense, or linked to low mood, it is worth talking to a clinician. Anicca is a support tool, not a diagnosis or treatment.",
      },
    ],
    relatedUses: ["stress-at-work-reset", "overthinking-at-night", "phone-addiction-interrupt"],
    relatedGuides: [
      { href: "/best-affirmation-apps-for-morning-anxiety/", label: "Best affirmation apps for morning anxiety" },
      { href: "/affirmation-app/a/morning-affirmations", label: "Morning affirmations" },
    ],
    checked: "2026-12-20",
  },
  {
    slug: "self-criticism-interrupt",
    h1: "How to stop negative self-talk",
    title: "How to stop negative self-talk | Anicca",
    description:
      "Negative self-talk is a habit of narration, not a report on the facts. Put one short, believable sentence where the harsh voice starts. Anicca on iPhone; support tool, not medical treatment.",
    answer:
      "Negative self-talk is a habit of narration, not a report on the facts. Interrupting it does not mean arguing yourself into feeling great; it means putting one short, believable sentence where the harsh voice usually starts. Anicca is built for that one sentence.",
    moment: [
      "Sends one short line by notification at the time you chose, chosen from your onboarding answers.",
      "Keeps one line on a Lock Screen widget so the sentence is there the next time you glance at the phone.",
      "Lets you check in daily and talk in chat, with no streaks and no scores.",
    ],
    steps: [
      "Download Anicca free on the App Store and answer the short onboarding questions.",
      "Pick self-criticism (or self-worth) and choose a time when the inner critic usually speaks.",
      "Allow notifications and add the Lock Screen widget so a line is in view before you unlock.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. If the inner critic is constant or linked to depression or trauma, talk to a clinician. A single sentence is a small tool, not a replacement for care.",
    faq: [
      {
        q: "How do I stop negative self-talk?",
        a: "Notice the sentence, ask whether it is a fact or a habit, and replace it with one short line you can actually believe. A daily line you chose earlier makes the replacement easier to reach in the moment.",
      },
      {
        q: "Is a daily affirmation app enough?",
        a: "It can help as one small piece alongside sleep, people you trust and professional care. It is not therapy and not a treatment.",
      },
      {
        q: "What does Anicca send me?",
        a: "One short, personal line at a time that you pick, chosen from your onboarding answers, delivered by notification at a time you chose, with daily check-ins and chat. No Manager model serves the product today.",
      },
      {
        q: "Is Anicca free?",
        a: `Anicca is free to download. ${ANICCA_FACTS.price}`,
      },
    ],
    relatedUses: ["rumination-interrupt", "stress-at-work-reset", "anxiety-spiral-interrupt"],
    relatedGuides: [
      { href: "/affirmation-app/a/affirmations-for-self-worth", label: "Affirmations for self-worth" },
      { href: "/affirmation-app/a/affirmations-for-self-love", label: "Affirmations for self-love" },
    ],
    checked: "2026-12-20",
  },
  {
    slug: "stress-at-work-reset",
    h1: "Stress at work: a 60-second reset",
    title: "Stress at work: a 60-second reset | Anicca",
    description:
      "Work stress narrows attention: everything looks urgent. A 60-second reset, one slow exhale and one short line chosen earlier, can end the escalation before you reply. Anicca on iPhone; support tool, not medical treatment.",
    answer:
      "Work stress narrows attention: everything looks urgent and the next message sets the tone. A 60-second reset does two things: a slow exhale and one short line you chose earlier. That is enough to end the escalation before you reply.",
    moment: [
      "Sends one short line by notification at a time you chose, for example right before a meeting or at the end of the workday.",
      "Keeps one line on a Lock Screen widget, so the reset is visible the moment you reach for the phone.",
      "Offers daily check-ins and chat, with no streaks and nothing to catch up on.",
    ],
    steps: [
      "Download Anicca free on the App Store and answer the short onboarding questions.",
      "Pick stress or burnout and choose a time that usually needs a reset, like 14:30 or just after work.",
      "Allow notifications and add the Lock Screen widget so one line is in view.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. If work stress is constant or comes with exhaustion, dread or physical symptoms, talk to a clinician or your doctor. A 60-second reset is a pause, not a cure.",
    faq: [
      {
        q: "How do I reset during work stress?",
        a: "Stop before replying: one slow exhale, read one sentence you chose earlier, then decide the next action. Keep it to a minute so you will actually do it during the workday.",
      },
      {
        q: "Can an app help with work stress?",
        a: "An app can put one short line in front of you at the time you picked. Anicca does that by notification and by Lock Screen widget. It is not a therapist and does not replace workplace changes or medical care.",
      },
      {
        q: "Does Anicca send notifications during the day?",
        a: "Yes, at the time you choose. The current App Store release sends one short, personal line at a time picked from your onboarding answers, with daily check-ins and chat.",
      },
      {
        q: "Is Anicca free?",
        a: `Anicca is free to download. ${ANICCA_FACTS.price}`,
      },
    ],
    relatedUses: ["anxiety-spiral-interrupt", "self-criticism-interrupt", "morning-anxiety"],
    relatedGuides: [
      { href: "/affirmation-app/a/affirmations-for-stress", label: "Affirmations for stress" },
      { href: "/affirmation-app/a/affirmations-for-burnout", label: "Affirmations for burnout" },
      { href: "/affirmation-app/a/affirmations-for-social-anxiety-at-work", label: "Affirmations for social anxiety at work" },
    ],
    checked: "2026-12-20",
  },
];

export function findUsePage(slug: string): UsePage | undefined {
  return USE_PAGES.find((p) => p.slug === slug);
}

export function allUseSlugs(): string[] {
  return USE_PAGES.map((p) => p.slug);
}
