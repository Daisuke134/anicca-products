export const AEO_CHECKED = "2026-12-20";

export const APP_STORE_APP_ID = "6755129214";

// Facts below were re-checked on 2026-12-20 (JST):
// - App Store listing via iTunes Lookup API (apps.apple.com id6755129214)
// - aniccaai.com/llms.txt (pricing, checked 2026-12-19)
// - aniccaai.com/affirmation-app (Lock Screen widget copy)
// - Daisuke134/anicca main: apps/mobile/anicca-ios/AniccaWidget/* (widgets + Live Activity)
// Nothing here may claim a Manager model is serving the product today.
export const ANICCA_FACTS = {
  name: "Anicca: Nudges & Streaks",
  version: "1.12.4",
  versionDate: "2026-12-15",
  rating: 5.0,
  ratingCount: 1,
  minOs: "iOS 16.6+",
  appStoreUrl: `https://apps.apple.com/app/id${APP_STORE_APP_ID}`,
  whatItIs:
    "An iPhone self-care app. The current App Store release sends one short, personal line at a time that the user picks, chosen from the user's answers, with daily check-ins and chat. No streaks.",
  price:
    "Free to download. Listed prices: Weekly $7.99; Annual $59.99 with a 3-day free trial; U.S. Lifetime $149.99 (checked 2026-12-19 in aniccaai.com/llms.txt; the live purchase screen shows your local price and terms).",
  timing:
    "Picks one short line from your onboarding answers and delivers it by notification at a time you pick, with daily check-ins and chat. Simulation-driven choice is what comes next; no Manager model serves the product today.",
  widgets:
    "Lock Screen widget (listed on the Anicca product page). The iOS source on main includes Home and Lock Screen widgets, a Live Activity, and an iOS 18 Control Widget (checked 2026-12-20).",
  platforms: "iPhone only, iOS 16.6 or later (App Store listing, checked 2026-12-20).",
  privacy:
    "Name, age and gender stay on your device per the App Store release notes for 1.12.1; raw behavior data is private and not sold (company.md).",
  limits:
    "Anicca is a support tool, not a medical treatment or a diagnosis. It is new and small: 1 App Store rating on 2026-12-20 (version 1.12.4). No Manager model serves the product today, and simulation-driven choice is not shipped yet.",
} as const;

export const USE_SCREENSHOT = {
  src: "/screenshots/en/nudge-card.png",
  alt: "Anicca iPhone screenshot: a short card with one line",
};

export const USE_SCREENSHOT_NOTIFICATION = {
  src: "/screenshots/en/notification.png",
  alt: "Anicca iPhone screenshot: a notification delivers one short reminder line",
};
