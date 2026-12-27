export const AEO_CHECKED = "2026-12-27";

export const APP_STORE_APP_ID = "6755129214";

// Facts below were re-checked on 2026-12-27 (JST):
// - App Store listing via iTunes Lookup API (apps.apple.com id6755129214)
// - Daisuke134/anicca main: apps/mobile/anicca-ios/AniccaWidget/* and aniccaios/V13/Elder/*
// Nothing here may claim a Manager model is serving the product today.
export const ANICCA_FACTS = {
  name: "Anicca – Buddhist AI Elder",
  version: "1.13.0",
  versionDate: "2026-12-27",
  rating: 5.0,
  ratingCount: 1,
  minOs: "iOS 16.6+",
  appStoreUrl: `https://apps.apple.com/app/id${APP_STORE_APP_ID}`,
  whatItIs:
    "A daily Buddhist practice for iPhone, led by an AI elder who speaks first. Short talks from Theravada Buddhist teachings, awareness bells, meditation from 1 to 60 minutes, walking meditation, kind deeds and the five precepts. Sits of up to 15 minutes are free.",
  price:
    "Anicca is free to download with optional in-app purchases. Check the Apple purchase screen for available plans, local prices and terms before you confirm a purchase.",
  timing:
    "Awareness bells arrive by notification during the day. When you open the app, the elder already has one practice that fits the hour. It takes today’s practice into account, and no Manager model serves the product today.",
  widgets:
    "Home Screen and Lock Screen widgets show today’s noticing, good deeds and your days of practice. Walking meditation shows your time on the Lock Screen (iOS source and App Store listing, checked 2026-12-27).",
  platforms: "iPhone only, iOS 16.6 or later (App Store listing, checked 2026-12-27).",
  privacy:
    "You can see what the elder remembers and delete it from the device. The app collects how you use it and the answers you tap, to improve it (App Store listing, checked 2026-12-27).",
  limits:
    "Anicca is a support tool, not a medical treatment or a diagnosis. The elder and its voice are AI. It is new and small: 1 US App Store rating on 2026-12-27 (version 1.13.0). No Manager model serves the product today.",
} as const;

export const USE_SCREENSHOT = {
  src: "/screenshots/en/elder-store-1.jpg",
  alt: "Anicca on the App Store: the AI elder sits by a cracked glass and says: But to me, this glass is already broken.",
};
