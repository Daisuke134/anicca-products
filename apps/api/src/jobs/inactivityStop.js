// Duolingo-style stop (Luis von Ahn, TED 2023): after 7 days without an app
// open, send one final notice, then send nothing.
//
// Flag: NUDGE_STOP_AFTER_7D_INACTIVE
//   unset / empty / 1 / true / on / yes → ON (production default)
//   0 / false / off / no → OFF (previous sender: keep scheduling affirmations)
//
// App opens are recorded by the authenticated foreground endpoint.

export const INACTIVITY_STOP_FLAG = 'NUDGE_STOP_AFTER_7D_INACTIVE';
export const INACTIVITY_THRESHOLD_MS = 7 * 24 * 60 * 60 * 1000;
export const FINAL_NOTICE_BODY = "These reminders don't seem to be working, so we'll stop for now";
export const INACTIVITY_FINAL_PROBLEM_TYPE = 'inactivity_final_notice';
// One row per profile: (profileId, problemType, scheduledTime, deliveryDayLocal).
export const FINAL_NOTICE_SCHEDULED_TIME = '00:00';
export const FINAL_NOTICE_DAY_YMD = '1970-01-01';

const OFF_VALUES = new Set(['0', 'false', 'off', 'no']);

export function inactivityStopEnabled(env = process.env) {
  const raw = env[INACTIVITY_STOP_FLAG];
  if (raw == null || String(raw).trim() === '') return true;
  return !OFF_VALUES.has(String(raw).trim().toLowerCase());
}

export function lastAppOpenTimestamp(lastActiveAt) {
  const ms = lastActiveAt?.getTime();
  return Number.isFinite(ms) ? ms : null;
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
