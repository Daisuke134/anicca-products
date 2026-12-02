import { describe, expect, it } from 'vitest';
import {
  FINAL_NOTICE_BODY,
  INACTIVITY_STOP_FLAG,
  INACTIVITY_THRESHOLD_MS,
  appOpenMsForToken,
  daysSinceAppOpen,
  decideInactivityReminder,
  inactivityStopEnabled,
  latestPushActivityMs,
} from '../inactivityStop.js';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse('2026-02-13T08:00:00.000Z');

describe('inactivityStopEnabled', () => {
  it('defaults ON when the flag is unset or empty', () => {
    expect(inactivityStopEnabled({})).toBe(true);
    expect(inactivityStopEnabled({ [INACTIVITY_STOP_FLAG]: '' })).toBe(true);
    expect(inactivityStopEnabled({ [INACTIVITY_STOP_FLAG]: '  ' })).toBe(true);
  });

  it('treats 0 / false / off / no as OFF and other values as ON', () => {
    for (const off of ['0', 'false', 'OFF', 'no', ' False ']) {
      expect(inactivityStopEnabled({ [INACTIVITY_STOP_FLAG]: off })).toBe(false);
    }
    for (const on of ['1', 'true', 'on', 'yes']) {
      expect(inactivityStopEnabled({ [INACTIVITY_STOP_FLAG]: on })).toBe(true);
    }
  });
});

describe('decideInactivityReminder', () => {
  it('keeps sending to someone active inside 7 days', () => {
    expect(decideInactivityReminder({
      enabled: true,
      lastAppOpenMs: NOW - 6 * DAY,
      nowMs: NOW,
      finalNoticeAlreadySent: false,
    })).toBe('send_normal');
    expect(decideInactivityReminder({
      enabled: true,
      lastAppOpenMs: NOW - INACTIVITY_THRESHOLD_MS + 1,
      nowMs: NOW,
      finalNoticeAlreadySent: false,
    })).toBe('send_normal');
  });

  it('sends one final notice at 7 days, then suppresses', () => {
    expect(decideInactivityReminder({
      enabled: true,
      lastAppOpenMs: NOW - INACTIVITY_THRESHOLD_MS,
      nowMs: NOW,
      finalNoticeAlreadySent: false,
    })).toBe('final_notice');
    expect(decideInactivityReminder({
      enabled: true,
      lastAppOpenMs: NOW - 8 * DAY,
      nowMs: NOW,
      finalNoticeAlreadySent: false,
    })).toBe('final_notice');
    expect(decideInactivityReminder({
      enabled: true,
      lastAppOpenMs: NOW - 8 * DAY,
      nowMs: NOW,
      finalNoticeAlreadySent: true,
    })).toBe('suppress');
  });

  it('keeps the previous sender when the flag is off or the open time is unknown', () => {
    expect(decideInactivityReminder({
      enabled: false,
      lastAppOpenMs: NOW - 30 * DAY,
      nowMs: NOW,
      finalNoticeAlreadySent: false,
    })).toBe('send_normal');
    expect(decideInactivityReminder({
      enabled: true,
      lastAppOpenMs: null,
      nowMs: NOW,
      finalNoticeAlreadySent: false,
    })).toBe('send_normal');
  });
});

describe('latestPushActivityMs', () => {
  it('does not treat a legacy APNs-failure updatedAt as an app open', () => {
    const created = NOW - 30 * DAY;
    const failedAt = NOW - DAY;
    const open = appOpenMsForToken(
      { updatedAt: new Date(failedAt), createdAt: new Date(created) },
      [new Date(failedAt + 5 * 1000)],
    );
    expect(open).toBe(created);
    expect(decideInactivityReminder({
      enabled: true, lastAppOpenMs: open, nowMs: NOW, finalNoticeAlreadySent: false,
    })).toBe('final_notice');

    const realOpen = appOpenMsForToken(
      { updatedAt: new Date(NOW - DAY), createdAt: new Date(created) },
      [new Date(NOW - 3 * DAY)],
    );
    expect(realOpen).toBe(NOW - DAY);
  });

  it('uses the newest token registration and ignores tokens with no stamp', () => {
    const older = NOW - 10 * DAY;
    const newer = NOW - 2 * DAY;
    expect(latestPushActivityMs([
      { createdAt: new Date(older) },
      { updatedAt: new Date(newer), createdAt: new Date(older) },
      {},
    ])).toBe(newer);
    expect(latestPushActivityMs([{}])).toBe(null);
    expect(daysSinceAppOpen(newer, NOW)).toBe(2);
    expect(FINAL_NOTICE_BODY).toBe("These reminders don't seem to be working, so we'll stop for now");
  });
});
