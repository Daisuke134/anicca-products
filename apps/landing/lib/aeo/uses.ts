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
    "Each page below starts with the moment you are in, then says plainly what Anicca does at that moment and what it does not do. Anicca is an AI elder who speaks first: a short Buddhist talk in the morning, an awareness bell during the day and a quiet look back at night. It is a support tool, not a medical treatment, and no Manager model serves the product today.",
};

export const USE_PAGES: UsePage[] = [
  {
    slug: "stop-doomscrolling",
    h1: "How to stop doomscrolling at night",
    title: "How to stop doomscrolling at night | Anicca",
    description:
      "A practical way to interrupt nighttime doomscrolling on iPhone: notice the reach, take one breath, and give the night a quiet end. Support tool, not medical treatment.",
    answer:
      "The loop breaks at the reach, not at the scroll: your thumb opens the feed before you decide to. The useful move is to notice the reach, take one breath, and give the last minutes of the day somewhere else to go.",
    moment: [
      "Rings an awareness bell during the day with a short question such as “Are you aware right now?”, so the pause comes to you.",
      "Sits with you for one minute before sleep, with a bell at the start and end, even with the screen off.",
      "Ends the day with a short look back, and nothing to scroll: there is no feed inside Anicca.",
    ],
    steps: [
      "Download Anicca free on the App Store. The elder greets you and asks what is weighing on you.",
      "Tell the elder what keeps you up. In the evening it hands you one thing: a short sit or a look back on the day.",
      "Allow notifications so the bells can find you during the day. Add the widget if you want your practice in view.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. If phone use is wrecking your sleep or mood for weeks, talk to a clinician. iPhone Screen Time limits do more for the habit itself; Anicca is the practice of noticing the reach.",
    faq: [
      {
        q: "What actually helps stop doomscrolling at night?",
        a: "Interrupt the reach before the open. Pieces that work together: charge the phone outside the bedroom, set an iPhone Screen Time limit for the app, and replace the first minute of scrolling with one minute of sitting. Anicca can sit that minute with you, with a bell at the end.",
      },
      {
        q: "Is Anicca a screen-time blocker?",
        a: "No. Anicca does not block apps or track screen time. It rings an awareness bell during the day and offers short practices. For blocking, use iPhone Screen Time or a dedicated blocker app.",
      },
      {
        q: "Is Anicca a meditation app for sleep?",
        a: "It does include meditation: 1 to 60 minutes with bells, up to 15 minutes free. The difference is that you do not pick from a library. An AI elder offers one thing that fits the hour. If you want sleep stories, music or courses, a larger meditation app fits better.",
      },
      {
        q: "Is Anicca free?",
        a: ANICCA_FACTS.price,
      },
    ],
    relatedUses: ["phone-addiction-interrupt", "overthinking-at-night", "anxiety-spiral-interrupt"],
    relatedGuides: [
      { href: "/affirmation-app/a/affirmations-for-overthinking-at-night", label: "Affirmations for overthinking at night" },
      { href: "/affirmation-app", label: "Anicca: the iPhone app" },
    ],
    checked: "2026-12-27",
  },
  {
    slug: "overthinking-at-night",
    h1: "How to stop overthinking at night",
    title: "How to stop overthinking at night | Anicca",
    description:
      "Night overthinking is the mind rehearsing the day on repeat. Look back once, on purpose, then sit for a minute and let the bell end it. Anicca on iPhone; support tool, not medical treatment.",
    answer:
      "At night the mind has fewer things to do, so it rehearses the day on repeat. The aim is not to force silence; it is to give the loop one small place to land, a single sentence chosen before the spiral starts, and to end the day on your terms.",
    moment: [
      "Rings an awareness bell during the day with a short question such as “Are you aware right now?”, so the pause comes to you.",
      "At night it hands you one thing: a look back on the day, then a short sit with a bell at the end, even with the screen off.",
      "Remembers what you said weighs on you. You can see what it remembers from the menu and delete it from the device.",
    ],
    steps: [
      "Download Anicca free on the App Store. The elder greets you and asks what is weighing on you.",
      "Choose what weighs on you, then open the app before bed. The elder offers one short practice for that hour.",
      "Allow notifications so the bells can find you during the day. Add the widget if you want your practice in view.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. Persistent insomnia or low mood deserves professional care. Anicca is not an alarm or a sleep tracker; it is a short practice at the end of the day.",
    faq: [
      {
        q: "Why is overthinking worse at night?",
        a: "With fewer distractions, attention turns inward and the mind replays conversations and rehearses tomorrow. That is normal, but it can turn into a loop. A short, specific sentence and a consistent wind-down routine help the loop land somewhere.",
      },
      {
        q: "Can an app stop overthinking?",
        a: "No app stops thoughts, and Anicca does not claim to. What you can practice is noticing that you are in the loop and coming back to one breath. For persistent anxiety, talk to a clinician.",
      },
      {
        q: "How does Anicca help at night?",
        a: "At night the elder offers a short look back on the day, then a short sit with a bell at the end. It works with the screen off. The elder’s offers follow the hour and what you have already done today; no Manager model serves the product today.",
      },
      {
        q: "Is Anicca free?",
        a: ANICCA_FACTS.price,
      },
    ],
    relatedUses: ["rumination-interrupt", "anxiety-spiral-interrupt", "stop-doomscrolling"],
    relatedGuides: [
      { href: "/affirmation-app/a/affirmations-for-overthinking-at-night", label: "Affirmations for overthinking at night" },
      { href: "/affirmation-app/a/affirmations-for-overthinking", label: "Affirmations for overthinking" },
    ],
    checked: "2026-12-27",
  },
  {
    slug: "anxiety-spiral-interrupt",
    h1: "What to try when the same worry keeps coming back",
    title: "When the same worry keeps coming back | Anicca",
    description:
      "Try a short pause with an AI elder on iPhone. Notice the thought, feel your feet on the floor, and choose what to do next.",
    answer:
      "You have already answered the worry once. If it starts up again, you can notice, “There’s that question again.” Feel your feet on the floor. If there is something you can do now, choose one small step. You can leave the rest for later.",
    moment: [
      "Rings an awareness bell during the day with a short question such as “Are you aware right now?”, so the pause comes to you.",
      "Opens a safety check when you tap “It’s hard now”. Choose “I need help” to see support resources.",
      "Offers a one-minute sit or slow walking (right, left) when sitting still is too much.",
    ],
    steps: [
      "Download Anicca free on the App Store. The elder greets you and asks what is weighing on you.",
      "If it fits, choose “The future” when the elder asks what weighs on you. Try a one-minute sit while things are calm.",
      "Allow notifications so the bells can find you during the day. Add the widget if you want your practice in view.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment and not a diagnosis. Anxiety disorders are treatable: talk to a clinician or therapist. If you are in immediate danger, contact your local emergency services.",
    faq: [
      {
        q: "What can I do when a worry keeps coming back?",
        a: "Try naming the thought, then notice one thing you can feel, such as your feet against the floor. You can pause there. If that feels uncomfortable, stop.",
      },
      {
        q: "Does Anicca treat anxiety?",
        a: "No. Anicca is a support tool, not a medical treatment, and it does not diagnose anything. It offers short talks, awareness bells and short sits. Treatment decisions belong with a qualified clinician.",
      },
      {
        q: "How is Anicca different from a meditation app for anxiety?",
        a: "The elder offers one short practice that fits the time of day. You can start with one minute. Tap “It’s hard now” for a safety check, then “I need help” to see support resources.",
      },
      {
        q: "Is a tool like Anicca enough on its own?",
        a: "Anicca offers a place to pause and practice. If anxiety is affecting everyday life, consider talking to a qualified professional.",
      },
    ],
    relatedUses: ["overthinking-at-night", "rumination-interrupt", "stress-at-work-reset"],
    relatedGuides: [
      { href: "/affirmation-app/a/affirmations-for-anxiety", label: "Affirmations for anxiety" },
      { href: "/affirmation-app/a/do-affirmations-help-anxiety", label: "Do affirmations help anxiety?" },
    ],
    checked: "2026-12-27",
  },
  {
    slug: "phone-addiction-interrupt",
    h1: "Phone addiction help: interrupt the reach for your phone",
    title: "Phone addiction help: interrupt the reach for your phone | Anicca",
    description:
      "Checking your phone happens before the decision to check it. A small delay, one breath and one friction point can interrupt the reach. Anicca on iPhone; support tool, not medical treatment.",
    answer:
      "Checking your phone happens before the decision to check it. The useful fix sits at that moment: a small delay, one breath, and one friction point. An app cannot rewire the habit alone, but it can train you to notice the reach.",
    moment: [
      "Rings an awareness bell during the day with a short question such as “Are you aware right now?”, so the pause comes to you.",
      "Offers slow walking (right, left) with your time on the Lock Screen: something to do with the phone put away.",
      "Shows one thing to do at a time. Inside Anicca there is no infinite scroll to fall into.",
    ],
    steps: [
      "Download Anicca free on the App Store. The elder greets you and asks what is weighing on you.",
      "When a bell comes, answer it, take one breath, and put the phone down. That is the whole practice.",
      "Allow notifications so the bells can find you during the day. Add the widget if you want your practice in view.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. It does not block apps or measure screen time. If phone use is damaging sleep, work or relationships, combine practical friction (Screen Time, charging the phone elsewhere) with professional help if it feels out of control.",
    faq: [
      {
        q: "Is Anicca a phone addiction app?",
        a: "Not in the blocking sense. Anicca does not block apps or track screen time. It rings an awareness bell during the day and offers short practices away from the feed. For blocking, use iPhone Screen Time or a blocker app.",
      },
      {
        q: "How do I stop checking my phone constantly?",
        a: "Add friction before the reach: turn off non-essential notifications, move the app off the first screen, set a Screen Time limit, and decide what you will do in the first minute instead. With Anicca, that minute can be a short sit with a bell at the end.",
      },
      {
        q: "Does Anicca block apps?",
        a: "No. Anicca is a daily Buddhist practice with an AI elder. For blocking websites and apps, look at iPhone Screen Time or a dedicated blocker.",
      },
      {
        q: "Is Anicca free?",
        a: ANICCA_FACTS.price,
      },
    ],
    relatedUses: ["stop-doomscrolling", "adhd-focus-nudge", "procrastination-nudge"],
    relatedGuides: [{ href: "/affirmation-app", label: "Anicca: the iPhone app" }],
    checked: "2026-12-27",
  },
  {
    slug: "proactive-habit-coaching",
    h1: "Proactive habit coaching on your iPhone",
    title: "Proactive habit coaching on your iPhone | Anicca",
    description:
      "A habit coach that only answers when you open it competes with the habit you want to change. In Anicca an AI elder speaks first and hands you one practice that fits the hour. Support tool, not medical treatment.",
    answer:
      "A habit coach that only answers when you open it competes with the habit you are trying to change. Proactive means it comes first: a bell during the day, and an elder who already has one thing ready when you open the app. You do not have to choose.",
    moment: [
      "Rings an awareness bell during the day with a short question such as “Are you aware right now?”, so the pause comes to you.",
      "Speaks first and hands you one thing that fits the hour: a talk, a sit, a good deed or a look back.",
      "Adds a drop to a water jar on each day you practice, so you can see the days fill up.",
    ],
    steps: [
      "Download Anicca free on the App Store. The elder greets you and asks what is weighing on you.",
      "Open the app at the hour you want to change (a morning start, a calmer evening). The elder chooses the practice; you do not have to.",
      "Allow notifications so the bells can find you during the day. Add the widget if you want your practice in view.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. There is no human coach: the elder is an AI, and its voice is made with AI. It chooses from the hour and what you have done today; no Manager model serves the product today.",
    faq: [
      {
        q: "What is proactive habit coaching?",
        a: "It means the coach moves first instead of waiting for you to choose. Anicca rings a bell during the day, and the elder already has one practice ready when you open the app: a talk, a sit, a kind deed or a look back.",
      },
      {
        q: "Does Anicca use a habit model to choose what it offers?",
        a: "Not in the current App Store release. The elder’s offer follows the hour and what you have already done today. Manager, the behavior model, is research in progress, and no Manager model serves the product today.",
      },
      {
        q: "What makes Anicca different from a habit tracker?",
        a: "A tracker asks you to log your habits. Anicca gives you the practice itself: a talk, a bell, a sit, a kind deed. It keeps a simple record of the days you practiced. If you want charts for many habits, a habit tracker fits better.",
      },
      {
        q: "Is Anicca free?",
        a: ANICCA_FACTS.price,
      },
    ],
    relatedUses: ["procrastination-nudge", "adhd-focus-nudge", "morning-anxiety"],
    relatedGuides: [
      { href: "/how-it-works", label: "How Anicca works" },
      { href: "/affirmation-app", label: "Anicca: the iPhone app" },
    ],
    checked: "2026-12-27",
  },
  {
    slug: "adhd-focus-nudge",
    h1: "ADHD focus reminder: gentle nudges on iPhone",
    title: "ADHD focus reminder: gentle nudges on iPhone | Anicca",
    description:
      "A reminder has to survive the moment it is needed: short, on screen, no setup. Anicca rings a short awareness bell during the day and offers one small practice at a time. Support tool, not diagnosis or treatment.",
    answer:
      "A reminder has to survive the moment it is needed: short, on screen, no setup. Anicca rings an awareness bell during the day and shows one small practice at a time, starting from one minute. It is a support tool: not a diagnosis, treatment, or medical device.",
    moment: [
      "Rings an awareness bell during the day with a short question such as “Are you aware right now?”, so the pause comes to you.",
      "Starts with one minute. You can stop at the bell or go on.",
      "Shows one thing to do on the screen, not a list, a dashboard or a course to catch up on.",
    ],
    steps: [
      "Download Anicca free on the App Store. The elder greets you and asks what is weighing on you.",
      "Take the first practice the elder offers. One minute counts.",
      "Allow notifications so the bells can find you during the day. Add the widget if you want your practice in view.",
    ],
    limits:
      "Anicca is not a medical treatment and does not diagnose ADHD. For assessment or medication, see a qualified clinician. iPhone Focus modes and Screen Time add tasks-level help; Anicca is one short practice at a time.",
    faq: [
      {
        q: "Is there an ADHD focus reminder app for iPhone?",
        a: "Anicca rings an awareness bell during the day and asks if you are aware right now. When you open it, there is one thing to do, from one minute. It is a support tool for noticing that focus slipped, not an ADHD treatment or diagnosis.",
      },
      {
        q: "Does Anicca treat ADHD?",
        a: "No. Anicca is a self-care support tool, not a medical treatment and not a diagnosis. ADHD assessment and treatment belong with a qualified clinician.",
      },
      {
        q: "What does the reminder look like?",
        a: "A short question or word from the elder, such as “Are you aware right now?”, delivered by notification during the day. You can answer with one tap.",
      },
      {
        q: "Is Anicca free?",
        a: ANICCA_FACTS.price,
      },
    ],
    relatedUses: ["procrastination-nudge", "phone-addiction-interrupt", "stress-at-work-reset"],
    relatedGuides: [{ href: "/affirmation-app", label: "Anicca: the iPhone app" }],
    checked: "2026-12-27",
  },
  {
    slug: "rumination-interrupt",
    h1: "How to stop ruminating",
    title: "How to stop ruminating | Anicca",
    description:
      "Rumination is the same thought turned over again. Name it, leave it unanswered for one minute, and come back to one breath. Anicca on iPhone; support tool, not medical treatment.",
    answer:
      "Rumination is the same thought turned over again, often about what you said or what might happen. It feels like problem-solving but produces no decision. A way out is to notice it, name it, and come back to one breath instead of another round.",
    moment: [
      "Rings an awareness bell during the day with a short question such as “Are you aware right now?”, so the pause comes to you.",
      "Teaches noticing in one short talk at a time: a thought is something that came, not something you must answer.",
      "Offers a short sit, or walking when the thoughts are loud. The bell tells you when it is over.",
    ],
    steps: [
      "Download Anicca free on the App Store. The elder greets you and asks what is weighing on you.",
      "Choose what weighs on you. When a bell comes and you are in the loop, tap that you noticed. Noticing is the practice.",
      "Allow notifications so the bells can find you during the day. Add the widget if you want your practice in view.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. If rumination is tied to depression, anxiety or OCD, talk to a clinician. Anicca is a daily practice, not a therapy session.",
    faq: [
      {
        q: "What is the difference between rumination and overthinking?",
        a: "Rumination usually circles the past (what happened, what I said). Overthinking often runs ahead to the future (what might happen). Both are loops you answer with more thought. The same interruption can help either.",
      },
      {
        q: "How do I break a rumination loop?",
        a: "Name it as rumination, decide not to answer the thought for a minute, and feel one breath from start to end. Change the scene if you can. Walking slowly, right, left, works when sitting does not.",
      },
      {
        q: "How does Anicca help with rumination?",
        a: "It trains the noticing. Bells during the day ask if you are aware right now, short talks explain why a thought does not need an answer, and short sits let you practice coming back. No Manager model serves the product today.",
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
    checked: "2026-12-27",
  },
  {
    slug: "procrastination-nudge",
    h1: "How to stop procrastinating",
    title: "How to stop procrastinating | Anicca",
    description:
      "Procrastination is usually about the size of the first step. Shrink the step, put a time to it, and begin with one minute. Anicca on iPhone; support tool, not medical treatment.",
    answer:
      "Procrastination is usually about the size of the first step, not laziness. Shrink the step and put a time to it. One quiet minute with a bell at the end can be enough to begin before avoidance sets in.",
    moment: [
      "Rings an awareness bell during the day with a short question such as “Are you aware right now?”, so the pause comes to you.",
      "Offers one small thing you can finish now: a one-minute sit or one kind deed.",
      "Has no backlog. The elder offers what fits this hour, not what you did not do yesterday.",
    ],
    steps: [
      "Download Anicca free on the App Store. The elder greets you and asks what is weighing on you.",
      "Sit for one minute at the time you meant to start, then open the task when the bell rings.",
      "Allow notifications so the bells can find you during the day. Add the widget if you want your practice in view.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. It is not a task manager and does not schedule your work. For deadlines and lists, pair it with your calendar or a to-do app.",
    faq: [
      {
        q: "How do I stop procrastinating right now?",
        a: "Make the first step small enough to start in two minutes, give it a specific time, and remove one source of friction (close the tab, put the phone face down). If you are too tense to start, sit for one minute first and begin when the bell rings.",
      },
      {
        q: "Is Anicca a task manager?",
        a: "No. Anicca does not hold tasks or deadlines. It is a daily Buddhist practice with an AI elder: short talks, awareness bells, short sits and one kind deed.",
      },
      {
        q: "How is a nudge different from a reminder?",
        a: "A reminder says what to do. A nudge changes the moment you are in. In Anicca it is a bell with a short question, such as “Are you aware right now?”.",
      },
      {
        q: "Is Anicca free?",
        a: ANICCA_FACTS.price,
      },
    ],
    relatedUses: ["adhd-focus-nudge", "phone-addiction-interrupt", "stress-at-work-reset"],
    relatedGuides: [
      { href: "/affirmation-app/a/affirmations-for-procrastination", label: "Affirmations for procrastination" },
      { href: "/affirmation-app/a/affirmations-for-motivation-when-tired", label: "Affirmations for motivation when tired" },
    ],
    checked: "2026-12-27",
  },
  {
    slug: "morning-anxiety",
    h1: "Morning anxiety: a short routine before you check your phone",
    title: "Morning anxiety routine for iPhone | Anicca",
    description:
      "Try one short practice before opening messages. Anicca offers a morning talk or a quiet minute on your iPhone.",
    answer:
      "Before you open your messages, notice what you are thinking about. You might listen to a short teaching or sit for one minute. Then decide what needs your attention this morning.",
    moment: [
      "Rings an awareness bell during the day with a short question such as “Are you aware right now?”, so the pause comes to you.",
      "Opens the morning with one short talk, spoken and written, then offers a short sit.",
      "Asks nothing first: the elder is already there, waiting with one breath.",
    ],
    steps: [
      "Download Anicca free on the App Store. The elder greets you and asks what is weighing on you.",
      "Open Anicca before your messages. The elder starts with one breath and one short story.",
      "Allow notifications so the bells can find you during the day. Add the widget if you want your practice in view.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. If morning dread comes with hopelessness, panic or weeks of lost sleep, talk to a clinician. This page is a routine for one minute, not a cure.",
    faq: [
      {
        q: "What can I try if I wake up feeling anxious?",
        a: "You might start with something you can feel, like the weight of your feet on the floor. If you want, listen to the morning talk before you open your messages.",
      },
      {
        q: "What is a simple morning routine for anxiety?",
        a: "Wake, one slow breath out, read one sentence you chose the night before, and only then pick up the phone. Keep it short enough that you will do it on a bad day.",
      },
      {
        q: "How does Anicca fit a morning routine?",
        a: "In the morning the elder opens with one breath and one short talk, spoken and written, then offers a short sit. You do not have to choose, and one minute is enough.",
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
    checked: "2026-12-27",
  },
  {
    slug: "self-criticism-interrupt",
    h1: "How to stop negative self-talk",
    title: "How to stop negative self-talk | Anicca",
    description:
      "Negative self-talk is a habit of narration, not a report on the facts. Notice the voice, and look back on the day without judging yourself. Anicca on iPhone; support tool, not medical treatment.",
    answer:
      "Negative self-talk is a habit of narration, not a report on the facts. Interrupting it does not mean arguing yourself into feeling great; it means noticing the voice as a voice, and looking at what really happened today.",
    moment: [
      "Rings an awareness bell during the day with a short question such as “Are you aware right now?”, so the pause comes to you.",
      "Looks back on the day with you through the five precepts, without judging yourself.",
      "Offers one small kindness you can do today, which is easier to believe than praise.",
    ],
    steps: [
      "Download Anicca free on the App Store. The elder greets you and asks what is weighing on you.",
      "Choose what weighs on you. In the evening, look back with the elder: what happened, not what is wrong with you.",
      "Allow notifications so the bells can find you during the day. Add the widget if you want your practice in view.",
    ],
    limits:
      "Anicca is a support tool, not a medical treatment. If the inner critic is constant or linked to depression or trauma, talk to a clinician. A daily practice is a small tool, not a replacement for care.",
    faq: [
      {
        q: "How do I stop negative self-talk?",
        a: "Notice the sentence, ask whether it is a fact or a habit, and say what happened in plain words instead. A short look back each evening makes this easier to reach in the moment.",
      },
      {
        q: "Is a daily affirmation app enough?",
        a: "It can help as one small piece alongside sleep, people you trust and professional care. It is not therapy and not a treatment.",
      },
      {
        q: "What does Anicca send me?",
        a: "Awareness bells during the day: a short word or question from the elder. When you open the app it offers one practice that fits the hour. No Manager model serves the product today.",
      },
      {
        q: "Is Anicca free?",
        a: ANICCA_FACTS.price,
      },
    ],
    relatedUses: ["rumination-interrupt", "stress-at-work-reset", "anxiety-spiral-interrupt"],
    relatedGuides: [
      { href: "/affirmation-app/a/affirmations-for-self-worth", label: "Affirmations for self-worth" },
      { href: "/affirmation-app/a/affirmations-for-self-love", label: "Affirmations for self-love" },
    ],
    checked: "2026-12-27",
  },
  {
    slug: "stress-at-work-reset",
    h1: "Stress at work: a 60-second reset",
    title: "Stress at work: a 60-second reset | Anicca",
    description:
      "Before replying to a tense message at work, take a minute to pause. Anicca can mark the time with a bell on your iPhone.",
    answer:
      "You read a tense message and start typing right away. Try leaving the draft unsent for one minute. Sit until the bell rings, then reread the message. What, if anything, needs an answer now?",
    moment: [
      "Rings an awareness bell during the day with a short question such as “Are you aware right now?”, so the pause comes to you.",
      "Offers a one-minute sit with a bell at the end, or slow walking between meetings.",
      "Works with the screen off, so you can put the phone face down and wait for the bell.",
    ],
    steps: [
      "Download Anicca free on the App Store. The elder greets you and asks what is weighing on you.",
      "At the first tight moment, take one minute: sit, breathe, and stop at the bell before you reply.",
      "Allow notifications so the bells can find you during the day. Add the widget if you want your practice in view.",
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
        a: "An app can give you one minute with a clear start and end. Anicca rings a bell, sits with you for one minute, and rings again. It is not a therapist and does not replace workplace changes or medical care.",
      },
      {
        q: "Does Anicca send notifications during the day?",
        a: "Yes, if you allow them. They are awareness bells: a short word or question from the elder, such as “Are you aware right now?”.",
      },
      {
        q: "Is Anicca free?",
        a: ANICCA_FACTS.price,
      },
    ],
    relatedUses: ["anxiety-spiral-interrupt", "self-criticism-interrupt", "morning-anxiety"],
    relatedGuides: [
      { href: "/affirmation-app/a/affirmations-for-stress", label: "Affirmations for stress" },
      { href: "/affirmation-app/a/affirmations-for-burnout", label: "Affirmations for burnout" },
      { href: "/affirmation-app/a/affirmations-for-social-anxiety-at-work", label: "Affirmations for social anxiety at work" },
    ],
    checked: "2026-12-27",
  },
];

export function findUsePage(slug: string): UsePage | undefined {
  return USE_PAGES.find((p) => p.slug === slug);
}

export function allUseSlugs(): string[] {
  return USE_PAGES.map((p) => p.slug);
}
