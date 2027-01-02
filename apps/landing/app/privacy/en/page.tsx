import type { Metadata } from 'next';

// GEO parity (audit 2026-11-22: this privacy page scored 79/100 with
// meta has_canonical=false / canonical_url empty, brand_entity
// has_about_link=false and google_ai G-CANONICAL fail 0/3). The
// canonical is this page's own real URL; the RSS type and og:image
// mirror app/layout.tsx (the real /feed.xml and the real app icon,
// 1024x1024, already the Organization logo in public/ai/summary.json).
// Title is unchanged; the description is app/layout.tsx's
// SITE_DESCRIPTION verbatim, which is the description this page
// already serves via the layout, so nothing about the policy
// text or its facts changes.
const PRIVACY_DESCRIPTION =
  'Anicca is a company run entirely by AI agents. Its products quietly take suffering off your plate: Life Manager for your time, and Anicca, an iPhone app aiming at simulation-based intervention.';

export const metadata: Metadata = {
  title: 'Privacy Policy | Anicca',
  description: PRIVACY_DESCRIPTION,
  alternates: {
    canonical: 'https://aniccaai.com/privacy',
    types: { 'application/rss+xml': 'https://aniccaai.com/feed.xml' },
  },
  openGraph: {
    title: 'Privacy Policy | Anicca',
    description: PRIVACY_DESCRIPTION,
    url: 'https://aniccaai.com/privacy',
    type: 'website',
    images: [
      {
        url: 'https://aniccaai.com/anicca-app-icon.png',
        width: 1024,
        height: 1024,
        alt: 'Anicca app icon',
      },
    ],
  },
};

const PRIVACY_PAGE_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Privacy Policy | Anicca',
  url: 'https://aniccaai.com/privacy/en',
  dateModified: '2027-01-02',
};

export default function PrivacyEN() {
  return (
    <main className="container mx-auto max-w-3xl px-4 py-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PRIVACY_PAGE_LD) }} />
      <h1 className="text-3xl font-bold text-foreground">Privacy Policy</h1>
      <p className="mt-6 text-muted-foreground">
        This policy describes how we handle user data, including personal information, in the Anicca iOS app (the &quot;Service&quot;).
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">1. Business Information</h2>
      <p className="mt-3 text-muted-foreground">Daisuke Narita (Individual Business Owner) / keiodaisuke@gmail.com</p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">2. Scope of Application</h2>
      <p className="mt-3 text-muted-foreground">
        This policy applies to the Service and related support communications. It also applies to our website pages that link to this policy.
        Version 1.13.0 and later do not offer AI chat or live voice calls. The descriptions of those features and optional research apply to earlier versions.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">3. Information We Collect</h2>
      <ul className="mt-3 list-disc pl-6 text-foreground space-y-2">
        <li>Device identifiers (e.g., identifierForVendor / device-id) used for basic functionality and fraud/abuse prevention</li>
        <li>Optional account information from Sign in with Apple (Apple user identifier; email/name only if provided)</li>
        <li>In-app settings and preferences (e.g., selected problems, language preference)</li>
        <li>Messages you send, recent conversation and replies in AI chat in earlier versions.</li>
        <li>When you set up or update your personal profile (your “twin”), it may include your answers about sleep, mornings, mood, support, routines and personality, and goals you enter in an interview.</li>
        <li>App usage/analytics events (e.g., onboarding progress, paywall events, notification interactions)</li>
        <li>From version 1.13.0, we use everyone’s practice types and answers to the elder’s prompts during setup and later (such as what is on your mind, your meditation experience and where you spend your days) to improve the app. From version 1.15.5, if you are installing the app for the first time, we ask how you heard about Anicca and tell Mixpanel which answer you chose or that you skipped the question. When you finish reviewing the five precepts, these analytics include only how many you marked as kept, without individual answers.</li>
        <li>Even in version 1.15.5, the app sends Mixpanel the exercise type, duration and your responses to cues. For exercises where you tap along to sounds, this includes the time in milliseconds between each cue and tap, and missed cues. These analytics are separate from practice sync below.</li>
        <li>From version 1.15.21: only if you turn on “One breath before you meet someone” in the menu and allow access to your iPhone calendar, the app reads, on your device, when events start, whether other people are attending and whether you declined, and reminds you five minutes before. It does not use event names, places or the names of other people. Event details are neither stored nor sent off your device. The weekdays and hours you mark as “Not this time” stay on your device. You can turn this off in the menu at any time.</li>
        <li>From version 1.15.21: when you tap Send on the feedback page, your rating, the topics you chose, your note, your language and the app version are sent to our server, and the people who make the app read them by email. No name or account ID is attached to the note.</li>
        <li>From version 1.15.0: if you let the elder choose the bell times and tap “I leave it to you” after reading about the draw, a random draw may let up to one bell a day rest. For each bell we record a random number for the draw, whether it was set to ring, the chance it had, the kind of bell, the message number, the planned time and the reason for that time, and whether you practised within two hours. We compare the bells that rang with those that rested to learn whether the bells help, and to improve the app. No bell rests on a day you say is hard. The draw does not run while you use manually set times.</li>
        <li>From version 1.15.0, AI plans your bells, a teaching and a meditation for the next day. Daily planning is on by default. Choosing “Not now” when the elder explains the bells stops new requests. Saving automatic times alone does not restart them. Daily planning is separate from analytics, practice sync and model training. When planning is on, even if sync or training is off, the app sends our server the following about once a day. It shares your selected answers about your concerns, meditation experience and usual location, the number of days since you began, recent practice times, types and durations, bell and reply counts by time, teachings you have heard, your app language and your UTC offset.</li>
        <li>For daily planning, the app sends the number of precepts you marked as kept for each day you answered all five in the seven days including today. In versions that track progress for planning, it also sends whether today is a hard day, totals for those seven days (moments of awareness, kind acts, minutes of meditation and precepts kept), and your current streak for each practice. The precept streak counts days you kept all five. Requests exclude your name, journal text, free text and individual precept answers. On hard days the plan calls for fewer bells and a shorter meditation. We also record the teaching, bell count, meditation type and duration, and AI model used.</li>
        <li>Weekly teachings (when available). Only people who read the weekly notice and choose to let the elder select a week of teachings will take part. Consent to the daily plan does not carry over. Your device chooses the teaching on the day you turn this setting on, including if you turn it on again. From the next day, when you use the app and the conditions are met, AI selects one recorded teaching per day for seven days starting with the request day. Your device decides whether and when to ring the bells and how long to meditate. You can stop new requests by withdrawing consent. The app also skips requests while you set your own times or on a day you say is hard.</li>
        <li>For weekly selection, the app sends our server the concern you selected, your app language, confirmation that this is not a hard day, your UTC offset to work out the local date, and records for the seven days ending yesterday. For each day these include your total minutes of sitting and walking, whether you recorded a kind act and, if you reviewed all five precepts, how many you marked as kept. Missing values stay unknown. If all seven days are blank, the app makes no request.</li>
        <li>Subscription status information (managed via App Store / RevenueCat)</li>
        <li>Support communications (e.g., emails you send to our support address)</li>
      </ul>

      <h3 className="mt-6 text-lg font-semibold text-foreground">Check-ins in the elder’s room</h3>
      <p className="mt-3 text-muted-foreground">
        In versions with check-ins, the elder may ask around day 7 and day 30 how heavily things weigh on you compared with your first day. You can skip the question. You get the same question and reply whatever you choose.
      </p>
      <p className="mt-3 text-muted-foreground">
        Your answer leaves your device only if you tap “OK to send” after answering. If you skip, close the app or tap “Don’t send”, we send neither the view nor your answer. Versions without this button and general TestFlight builds send nothing about the check-in. We may also show the button in a dedicated test build.
      </p>
      <p className="mt-3 text-muted-foreground">
        If you tap “OK to send”, the app tells Mixpanel which question it was (day 7 or day 30), which of the four choices you picked and the time the question appeared. These records carry the same details as our other usage events, such as your user ID, session, app version, language and region. They do not repeat the concern you chose on your first day or include any free text, but they share a user ID with the setup answers described above.
      </p>
      <p className="mt-3 text-muted-foreground">
        We count these answers to learn whether things are getting lighter for people and to improve the app. We do not use your answer as proof that the app caused a change.
      </p>
      <p className="mt-3 text-muted-foreground">
        To take it back, choose “Take back the answer I sent” in the app menu, using the same account on the same device. The app marks your Mixpanel profile, and we leave the answer out of counts made after the mark arrives. This does not delete the record already sent. To request deletion, see section 11.
      </p>

      <h3 className="mt-6 text-lg font-semibold text-foreground">Practice sync and model training</h3>
      <p className="mt-3 text-muted-foreground">Version 1.15.5 does not have practice sync. In versions with “Save practice records to server”, introduced in 1.15.31, the setting is on by default. You can change it in the app menu.</p>
      <p className="mt-3 text-muted-foreground">While it is on, we save your existing practice journal and new records in our Railway PostgreSQL database under your Anicca account or guest ID. Records include meditation time, your answer for each precept, counts of good deeds and moments of awareness, nightly reviews, local date, time of entry, language and region, app version, build and distribution channel. We mark entries where only the date is known, such as past journal entries. This sync excludes chats and free text.</p>
      <p className="mt-3 text-muted-foreground">In versions that also sync timed sessions, we save the type, start time and duration of each new meditation or exercise, whether you completed or interrupted it, and the number of cues. For up to the first 200 cues per session, we record response times in milliseconds relative to the cue, including early taps, and mark missed cues.</p>
      <p className="mt-3 text-muted-foreground">Our server prepares a personal summary for your authenticated account or guest ID. It separates journal entries from timed sessions. It gives separate counts for how many precepts you answered and how many you kept. The summary ends on the requested date or, if none is specified, the date of your most recent record. It includes totals for the seven days ending on that date and the previous seven, consecutive days of completed meditation and responses by exercise over 14 days. Editing your journal does not add sessions. We exclude early taps and missed cues from the average response time.</p>
      <p className="mt-3 text-muted-foreground">“Allow use for model training” is off by default. Your personal summary works without this permission. Only records sent as eligible while your separate permission is active can be used for training. Training data includes the number of precepts answered and kept, excluding individual answers. Once our server receives your withdrawal, we exclude your past records from future training too.</p>
      <p className="mt-3 text-muted-foreground">Turning off storage or deleting your account deletes your practice records from our server. When you turn off storage, we keep the revoked consent ID to prevent uploads under that permission. While offline, your device queues records and deletion requests. Turning off storage clears unsent records. Pending requests are sent when you reconnect. Turning off storage leaves on-device totals and product analytics, including exercise responses, in place and does not change your research consent.</p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">4. Main Collection Methods</h2>
      <ul className="mt-3 list-disc pl-6 text-foreground space-y-2">
        <li>Information you enter in the app</li>
        <li>Information generated by your interactions with the app (events/logs)</li>
        <li>Information received from the App Store and our subscription infrastructure (RevenueCat)</li>
        <li>Support inquiries sent to our support desk</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-foreground">5. Purpose of Use</h2>
      <ul className="mt-3 list-disc pl-6 text-foreground space-y-2">
        <li>Provide and improve the Service</li>
        <li>Features that use your profile can tailor replies to your answers and goals. Sections 6 and 7 describe live calls and optional research in earlier versions.</li>
        <li>Deliver notifications you opt into and measure engagement to improve them</li>
        <li>Manage subscriptions and entitlement status</li>
        <li>Analytics, debugging, and security measures</li>
        <li>Respond to support inquiries and send important notices</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-foreground">6. Third-Party Provision and Outsourcing</h2>
      <p className="mt-3 text-muted-foreground">
        We use the following vendors to operate the Service. Information may be transmitted to them as necessary for service provision.
      </p>
      <ul className="mt-3 list-disc pl-6 text-foreground space-y-2">
        <li>Apple (App Store billing, Sign in with Apple, SKAdNetwork attribution, and related platform services)</li>
        <li>RevenueCat (subscription/entitlement management)</li>
        <li>PostHog measures notification receipt while the app is in the foreground and records notification opens. To match sends with opens, we may link two identifiers in PostHog, the previous ID used in the app and your server profile ID.</li>
        <li>Mixpanel (product analytics)</li>
        <li>Singular (mobile measurement and attribution in earlier versions. We removed the Singular SDK from the app in version 1.12.9.)</li>
        <li>Railway / hosting providers (API hosting and operational logs)</li>
        <li>AI providers for the elder’s daily plan, from version 1.15.0: OpenRouter, which passes the request to Anthropic. Our server shares the daily planning details in section 3 except your UTC offset. This includes whether today is a hard day, practice totals and streaks. We leave out your name and account and device identifiers.</li>
        <li>For weekly teachings, we skip new AI requests if the configured endpoint or model differs from the one we specify. OpenRouter passes only your selected concern, language and the seven days of records described in section 3 to Anthropic. Neither provider receives dates, your UTC offset, whether the day is hard, your name, account or device identifiers, individual precept answers, diary entries or free text from you.</li>
        <li>AI providers for chat in earlier versions. With your consent, the app sends your message, language and recent conversation to our server for text chat. Our server may pass them to an AI provider to generate a reply. Your profile syncs separately. Features that use your profile may also send relevant details to the provider. We exclude the name, age and gender fields from your setup profile when sending chat requests. Anything you type in a message can be sent as part of that message.</li>
      </ul>

      <h3 className="mt-6 text-lg font-semibold text-foreground">Live voice calls in earlier versions, where available</h3>
      <p className="mt-3 text-muted-foreground">
        In addition to consent for AI chat, calls require Sign in with Apple, separate consent to send audio and microphone access on your iPhone.
        During a call, your microphone audio streams to OpenAI to generate replies. The camera stays off.
        Ask anyone nearby for permission if the microphone might pick up their voice.
      </p>
      <p className="mt-3 text-muted-foreground">
        Ending a call leaves consent in place. While consent and microphone access are valid, tapping the phone icon may start another call without a prompt.
        Choosing “Withdraw live-audio consent” on the call screen stops the call on this device immediately. The app needs a connection to update your account. Once updated, your next call requires fresh consent.
        You can also change microphone access in iPhone Settings.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">7. Optional research</h2>
      <p className="mt-3 text-muted-foreground">
        This section covers research in earlier versions. Version 1.13.0 and later have no switch for this program and send it no new records. Practice sync, permission for model training and the bell draw in section 3 have separate settings. The draw starts only if you accept it in the app.
        In those versions, research is off by default. You can use the app without joining. If you opt in, we study when Anicca responds or chooses to stay silent
        and what happens next. We may record when the app displays a reply or delivers a notification, and whether you open the notification, reply or complete a step.
        You can also send an optional rating of how you felt after a reply.
      </p>
      <p className="mt-3 text-muted-foreground">
        The app links these events using IDs. It sends event types, times, consent status, turn counts, app version, how a response was selected
        and a hash (a code calculated from your answers and turn count). In some versions, text you enter in an interview, such as a goal,
        also contributes to the hash. Research records exclude your name and the text of your messages and goals.
      </p>
      <p className="mt-3 text-muted-foreground">
        Turning research off in the app menu stops new research records on this device for the current account or guest only. It leaves other accounts on this device unchanged. The app discards pending reports for that account or guest and queues requests
        to stop research use of past records for IDs still on this device. Sending a request requires a connection and the same account or guest identity.
        You may be unable to rejoin. Withdrawing consent does not automatically delete past records. To request deletion, see section 11.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">8. Data We Do Not Collect</h2>
      <p className="mt-3 text-muted-foreground">
        The Service does not access HealthKit data, motion/activity data, or Screen Time data.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">9. Retention Period and Deletion</h2>
      <ul className="mt-3 list-disc pl-6 text-foreground space-y-2">
        <li>To avoid repeating a check-in, the app stores the milestone and display date on your device. If you send an answer, it also stores the question number and the user ID it was sent under, so that you can take it back. If you choose “More”, the app offers support and records that date on your device whether or not you share. Clearing these records from your device does not delete records already sent to Mixpanel, and the menu can no longer take the answer back. To request deletion, see section 11.</li>
        <li>The app stores a guest identifier and recent chat history on your device. It can save your profile on our server under a coded identifier.</li>
        <li>To manage calls and usage limits, we record the consent status, notice version, update time, call ID and call status for your account. Withdrawing audio consent does not automatically delete these records.</li>
        <li>The app keeps pending research uploads separately for each account or guest on the device. Our server links received records to a coded identifier. Once a withdrawal is recorded, we exclude that identity’s records from research counts.</li>
        <li>The elder’s daily plans: kept on our server for about 30 days under a code that stands for you, then deleted. The latest plan is also kept on your device.</li>
        <li>The weekly selection applies for seven days starting on the day it is made. Our server keeps the start date, UTC offset, language, reservation status and order of teachings for about 30 days under a code that stands for you. The next time the server saves a new plan, it deletes records older than 30 days.</li>
        <li>To compare days when you practised after seeing a teaching, your device alone keeps the date and time you first saw it, how it was selected (for example, by AI or your device), your kind act count and whether you had reviewed all five precepts at that point, and whether you did each practice later that day. It keeps the last 28 calendar days. If you pause, it clears older entries the next time it uses these records. Withdrawing consent clears the weekly schedule and comparison records on your device.</li>
        <li>To track what we pay for AI, we keep the time of each request, model, usage and cost without personal identifiers, answers or practice records. Separately, to count people each month, we use a code for each person and their request count for the current and previous month in UTC. Older entries are removed the next time the service starts, handles a plan request or processes a deletion. When you delete your account, we delete your reservations, plans and monthly entries. Cost records without personal identifiers remain.</li>
        <li>Authentication tokens (if any): Stored on device and deleted upon logout or invalidation</li>
        <li>Support history: Stored for a reasonable period to respond and maintain records</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-foreground">10. Security Measures</h2>
      <ul className="mt-3 list-disc pl-6 text-foreground space-y-2">
        <li>Secure communication (HTTPS/TLS)</li>
        <li>Appropriate access controls and operational monitoring</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold text-foreground">11. User Rights</h2>
      <p className="mt-3 text-muted-foreground">
        Users can request disclosure, correction, suspension of use, or deletion of their information. Please contact keiodaisuke@gmail.com.
      </p>

      <h3 className="mt-6 text-lg font-semibold text-foreground">Account Deletion (iOS)</h3>
      <p className="mt-3 text-muted-foreground">
        If the app provides an account deletion function, you can complete it within the app from the account section.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">12. Cookies</h2>
      <p className="mt-3 text-muted-foreground">
        The landing page does not set analytics cookies. We use a first-party, cookieless pageview/event counter on aniccaai.com that stores only aggregate path and funnel counts (no IP addresses, no device identifiers, no personal profiles).
      </p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">13. Use by Minors</h2>
      <p className="mt-3 text-muted-foreground">Users under 13 years of age cannot use this service without parental consent.</p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">14. Compliance</h2>
      <p className="mt-3 text-muted-foreground">We comply with the Personal Information Protection Act and other related laws and guidelines.</p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">15. Revisions</h2>
      <p className="mt-3 text-muted-foreground">When revisions are made, we will announce them on this page, and important changes will be notified through in-app notifications, etc.</p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">15a. TikTok and YouTube Publishing</h2>
      <p className="mt-3 text-muted-foreground">Our publishing tool (the &quot;Anicca&quot; app on TikTok for Developers and Google/YouTube) connects only to accounts that we own or that explicitly authorize it. When connected, it may access: TikTok basic profile information (open ID, display name, avatar), TikTok profile and video statistics (follower, like, and view counts), and the TikTok video list; and on YouTube, channel information, the list of uploaded videos, and their view statistics. We use this data only to publish our own content and to show performance statistics to ourselves. We do not sell this data, do not share it with third parties for advertising, and do not use it for any other purpose. Access tokens are stored securely and deleted when access is revoked. You can revoke access at any time in your TikTok or Google account settings, or request deletion by contacting keiodaisuke@gmail.com. Our use of YouTube data complies with the Google API Services User Data Policy.</p>

      <h2 className="mt-10 text-xl font-semibold text-foreground">16. Contact</h2>
      <p className="mt-3 text-muted-foreground">Please contact keiodaisuke@gmail.com.</p>

      <p className="mt-10 text-muted-foreground">
        <a href="/about" className="underline">About Anicca →</a>
      </p>

      <p className="mt-12 text-right text-sm text-muted-foreground">Last Updated: <time dateTime="2027-01-02">January 2, 2027</time></p>
    </main>
  );
}










