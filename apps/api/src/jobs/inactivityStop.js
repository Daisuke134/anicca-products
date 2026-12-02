// Duolingo-style stop (Luis von Ahn, TED 2023): after 7 days without an app
// open, send one final notice, then send nothing.
//
// Flag: NUDGE_STOP_AFTER_7D_INACTIVE
//   unset / empty / 1 / true / on / yes → ON (production default)
//   0 / false / off / no → OFF (previous sender: keep scheduling affirmations)
//
// "App open" here is the latest push_tokens.updated_at (else created_at).
// The iOS client calls registerForRemoteNotifications on launch and on
// becoming active, and POST /api/mobile/push/token stamps updated_at.
// The sender must not write that column: an APNs failure is not an app open.
// Rows written before that change can still carry a failure timestamp. If
// updated_at sits within FAILURE_STAMP_WINDOW_MS of a failed send attempt,
// it is that legacy write, and the open time falls back to created_at.
// Apple may skip the token callback when the token is unchanged, so a person
// who is opening the app can still look inactive. A missing timestamp is
// unknown, not inactive, and keeps the previous send behavior.

export const INACTIVITY_STOP_FLAG = 'NUDGE_STOP_AFTER_7D_INACTIVE';
export const INACTIVITY_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000;
export const FINAL_NOTICE_BODY = "These reminders don't seem to be working, so we'll stop for now";
export const INACTIVITY_FINAL_PROBLEM_TYPE = 'inactivity_final_notice';
// One row per profile: (profileId, problemType, scheduledTime, deliveryDayLocal).
export const FINAL_NOTICE_SCHEDULED_TIME = '00:00';
export const FINAL_NOTICE_DAY_YMD = '1970-01-01';
// Claim-time lastAttemptAt is stamped before the APNs call; updated_at was
// stamped in the catch. A couple of minutes covers that round trip.
export const FAILURE_STAMP_WINDOW_MS = 2 * 60 * 1000;
export const FINAL_NOTICE_SENDING_LEASE_MS = 5 * 60 * 1000;

const OFF_VALUES = new Set(['0', 'false', 'off', 'no']);

export function inactivityStopEnabled(env = process.env) {
  const raw = env[INACTIVITY_STOP_FLAG];
  if (raw == null || String(raw).trim() === '') return true;
  return !OFF_VALUES.has(String(raw).trim().toLowerCase());
}

function stampMs(value) {
  if (!value) return null;
  const ms = new Date(value).getTime();
  return Number.isNaN(ms) ? null : ms;
}

// updatedAt is ignored when it matches a failed send attempt (the pre-fix
// sender wrote it in the APNs catch). createdAt remains the last registration
// we can still trust.
export function appOpenMsForToken(token, failureAttemptAts = []) {
  const updatedMs = stampMs(token?.updatedAt);
  const createdMs = stampMs(token?.createdAt);
  if (updatedMs == null) return createdMs;
  const masked = (failureAttemptAts || []).some(attempt => {
    const attemptMs = stampMs(attempt);
    return attemptMs != null && Math.abs(attemptMs - updatedMs) <= FAILURE_STAMP_WINDOW_MS;
  });
  return masked ? createdMs : updatedMs;
}

export function latestPushActivityMs(tokens, failureAttemptsByTokenId = new Map()) {
  let latest = null;
  for (const token of tokens || []) {
    const attempts = failureAttemptsByTokenId.get?.(token?.id) || [];
    const ms = appOpenMsForToken(token, attempts);
    if (ms == null) continue;
    if (latest == null || ms > latest) latest = ms;
  }
  return latest;
}

export function daysSinceAppOpen(lastAppOpenMs, nowMs) {
  if (lastAppOpenMs == null || nowMs == null) return null;
  const delta = nowMs - lastAppOpenMs;
  if (!Number.isFinite(delta) || delta < 0) return 0;
  return Math.floor(delta / (24 * 60 * 60 * 1000));
}

// 'send_normal' | 'final_notice' | 'suppress'
export function decideInactivityReminder({ enabled, lastAppOpenMs, nowMs, finalNoticeAlreadySent }) {
  if (!enabled) return 'send_normal';
  if (lastAppOpenMs == null || nowMs == null) return 'send_normal';
  if (nowMs - lastAppOpenMs < INACTIVITY_THRESHOLD_MS) return 'send_normal';
  return finalNoticeAlreadySent ? 'suppress' : 'final_notice';
}
