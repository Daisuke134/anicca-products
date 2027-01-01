import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../services/subscriptionStore.js', () => ({
  getEntitlementState: vi.fn(async () => ({ plan: 'pro', status: 'active', currentPeriodEnd: null })),
}));

import * as pushEnv from '../../utils/pushEnv.js';
import { prismaMock } from '../../test/setup.js';

import { isSlotDue, effectiveDeliveryDayLocal, ymdFromDateOnly, selectFreeDailySlots, runProblemNudgeApnsSender as runSender } from '../problemNudgeApnsSenderJob.js';
import { ApnsError } from '../../services/apns/apnsClient.js';
import { getEntitlementState } from '../../services/subscriptionStore.js';

let PROFILE_ID;
let sequence = 0;

// Exercise the retained delivery contracts with the hold lifted in this fixture only.
function runProblemNudgeApnsSender(now, options) {
  vi.spyOn(pushEnv, 'MANAGER_GENERATED_PUSH_ENABLED', 'get').mockReturnValue(true);
  return runAt(now, options);
}

function runAt(now, options) {
  vi.setSystemTime(now);
  return runSender(now, options);
}
const ENV_KEYS = [
  'PUSH_ENV',
  'APNS_ENV',
  'APNS_ENDPOINT',
  'RAILWAY_ENVIRONMENT',
  'RAILWAY_ENVIRONMENT_NAME',
  'MANAGER_PRODUCT_URL',
  'MANAGER_SENDER_TOKEN',
  'POSTHOG_API_KEY',
  'POSTHOG_HOST',
  'NUDGE_STOP_AFTER_7D_INACTIVE',
];
const ORIGINAL_ENV = Object.fromEntries(ENV_KEYS.map(key => [key, process.env[key]]));

function restoreEnv() {
  for (const key of ENV_KEYS) {
    if (ORIGINAL_ENV[key] === undefined) delete process.env[key];
    else process.env[key] = ORIGINAL_ENV[key];
  }
}

function managerDecisionResponse(requestBody, patch) {
  const requested = JSON.parse(requestBody).decisions[0];
  return {
    decisions: [{
      delivery_id: requested.delivery_id,
      backend: 'manager-v1',
      policy_version: 'manager-generated-v1',
      send: true,
      assigned_probability: 0.5,
      chosen: { text: 'A short line.', kind: 'reflection' },
      ...patch,
    }],
  };
}

describe('problemNudgeApnsSenderJob helpers', () => {
  it('isSlotDue is true only at the exact scheduled minute', () => {
    const nowUtc = new Date('2026-02-13T07:30:00.000Z');
    expect(isSlotDue({ nowUtc, timezone: 'UTC', scheduledTime: '07:30' })).toBe(true);
    expect(isSlotDue({ nowUtc, timezone: 'UTC', scheduledTime: '07:29' })).toBe(false);
    expect(isSlotDue({ nowUtc, timezone: 'UTC', scheduledTime: '07:31' })).toBe(false);
    const later = new Date('2026-02-13T07:35:00.000Z');
    expect(isSlotDue({ nowUtc: later, timezone: 'UTC', scheduledTime: '07:30' })).toBe(false);
  });

  it('isSlotDue does not backfill a previous-day slot after midnight', () => {
    const nowUtc = new Date('2026-02-13T00:05:00.000Z');
    expect(isSlotDue({ nowUtc, timezone: 'UTC', scheduledTime: '00:05' })).toBe(true);
    expect(isSlotDue({ nowUtc, timezone: 'UTC', scheduledTime: '23:45' })).toBe(false);
    expect(isSlotDue({ nowUtc, timezone: 'UTC', scheduledTime: '00:00' })).toBe(false);
  });

  it('effectiveDeliveryDayLocal uses previous local date for staying_up_late 00:00/01:00', () => {
    const nowUtc = new Date('2026-02-13T08:05:00.000Z'); // 00:05 in America/Los_Angeles (PST)
    const tz = 'America/Los_Angeles';
    const a = effectiveDeliveryDayLocal({ nowUtc, timezone: tz, problemType: 'staying_up_late', scheduledTime: '00:00' });
    const b = effectiveDeliveryDayLocal({ nowUtc, timezone: tz, problemType: 'staying_up_late', scheduledTime: '22:00' });
    expect(a).not.toBe(b);
  });

  it('ymdFromDateOnly does not shift date-only values for non-UTC timezones', () => {
    // Regression test: previously we ran DATE through toLocalDateString(Date, timezone),
    // which shifted (e.g. America/Los_Angeles) and broke dayIndex.
    expect(ymdFromDateOnly(new Date('2026-02-13T00:00:00.000Z'))).toBe('2026-02-13');
  });

  it('selectFreeDailySlots picks 3 stable slots closest to 09:00/14:00/20:00', () => {
    const out = selectFreeDailySlots(['obsessive', 'rumination', 'staying_up_late']);
    expect(out).toHaveLength(3);
    expect(out).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ problemType: 'obsessive', scheduledTime: '09:00' }),
        expect.objectContaining({ problemType: 'rumination', scheduledTime: '14:00' }),
        expect.objectContaining({ problemType: 'staying_up_late', scheduledTime: '20:00' }),
      ])
    );
  });
});

describe('runProblemNudgeApnsSender', () => {
  let fetchUrls;
  let decisionPatch;
  let posthogImpl;
  let fetchSpy;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    PROFILE_ID = '00000000-0000-0000-0000-' + String(++sequence).padStart(12, '0');
    vi.clearAllMocks();
    restoreEnv();
    process.env.PUSH_ENV = 'dev';
    process.env.APNS_ENDPOINT = 'development';
    process.env.MANAGER_PRODUCT_URL = 'http://manager.test';
    process.env.MANAGER_SENDER_TOKEN = 'synthetic-manager-token';
    delete process.env.POSTHOG_API_KEY;

    decisionPatch = {};
    posthogImpl = async () => ({ ok: true, status: 200 });
    fetchUrls = [];
    fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, options) => {
      const href = String(url);
      fetchUrls.push(href);
      if (href.includes('/manager/push-decisions')) {
        return new Response(JSON.stringify(managerDecisionResponse(options.body, decisionPatch)), { status: 200 });
      }
      if (href.includes('posthog.com')) return posthogImpl(href, options);
      throw new Error(`unexpected fetch ${href}`);
    });

    getEntitlementState.mockResolvedValue({ plan: 'pro', status: 'active', currentPeriodEnd: null });

    prismaMock.$executeRaw.mockResolvedValue(0);
    prismaMock.$transaction.mockImplementation(async fn => fn(prismaMock));
    prismaMock.pushToken.findFirst.mockResolvedValue({ id: 'ptok-1' });
    prismaMock.pushToken.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.pushToken.findMany.mockResolvedValue([
      { id: 'ptok-1', profileId: PROFILE_ID, deviceId: 'device-1', token: 'a'.repeat(64), updatedAt: new Date(0) },
    ]);
    prismaMock.userSetting.findUnique.mockResolvedValue({
      notificationsEnabled: true,
      timezone: 'UTC',
      language: 'en',
    });
    prismaMock.profile.findUnique.mockResolvedValue({ createdAt: new Date('2026-02-01T00:00:00.000Z'), metadata: {} });
    prismaMock.nudgeOutcome.findMany.mockResolvedValue([]);
    prismaMock.nudgeDelivery.findFirst.mockResolvedValue(null);
    prismaMock.nudgeDelivery.count.mockResolvedValue(0);
    prismaMock.nudgeDelivery.create.mockImplementation(async ({ data }) => ({ id: data.id }));
    prismaMock.nudgeDelivery.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.nudgeDelivery.update.mockResolvedValue({});
    prismaMock.nudgeDeliverySend.findUnique.mockResolvedValue(null);
    prismaMock.nudgeDeliverySend.create.mockResolvedValue({ id: 'send-1', status: 'queued', nextAttemptAt: null, attemptCount: 0 });
    prismaMock.nudgeDeliverySend.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.nudgeDeliverySend.update.mockResolvedValue({});
    prismaMock.pushToken.update.mockResolvedValue({});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    restoreEnv();
  });

  function acceptedClient() {
    return { sendAlert: vi.fn().mockResolvedValue({ ok: true, apnsId: 'apns-1' }) };
  }

  function posthogUrls() {
    return fetchUrls.filter(href => href.includes('posthog.com'));
  }

  it.each([
    ['free', 'ja', '11:00', 'true'],
    ['pro', 'en', '12:30', 'false'],
  ])('holds ordinary %s pushes before inference or dispatch (%s)', async (plan, language, utc, stop) => {
    process.env.NUDGE_STOP_AFTER_7D_INACTIVE = stop;
    getEntitlementState.mockResolvedValue({ plan });
    prismaMock.userSetting.findUnique.mockResolvedValue({ notificationsEnabled: true, timezone: 'Asia/Tokyo', language });
    decisionPatch = { chosen: { text: 'What is one thing within reach right now that feels slightly comforting?' } };
    const apnsClient = acceptedClient();
    const now = new Date(`2026-02-13T${utc}:00Z`);
    const result = await runAt(now, { apnsClient });

    expect(result).toMatchObject({ ok: true, queued: 0, sent: 0, failed: 0 });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(prismaMock.nudgeDelivery.create).not.toHaveBeenCalled();
    expect(prismaMock.nudgeDeliverySend.create).not.toHaveBeenCalled();
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
    expect(prismaMock.pushToken.updateMany).not.toHaveBeenCalled();
  });

  it('shares a declined decision across overlapping ticks and devices', async () => {
    const now = new Date('2026-02-13T08:00:00Z');
    decisionPatch = { send: false };
    prismaMock.pushToken.findMany.mockResolvedValue(['a', 'b'].map(id => ({
      id, deviceId: id, profileId: PROFILE_ID, token: id.repeat(64), updatedAt: now,
    })));
    const apnsClient = acceptedClient();
    await Promise.all([1, 2].map(() => runProblemNudgeApnsSender(now, { apnsClient })));
    expect(fetchUrls.filter(url => url.endsWith('/push-decisions'))).toHaveLength(1);
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
  });

  it.each([[0, 15000], [59000, 1000]])('discards a late decision at %i ms into the minute', async (offset, budget) => {
    const now = new Date(Date.parse('2026-02-13T08:00:00Z') + offset);
    const apnsClient = acceptedClient();
    fetchSpy.mockImplementationOnce(async (_, options) => {
      vi.setSystemTime(now.getTime() + budget);
      return new Response(JSON.stringify(managerDecisionResponse(options.body)));
    });
    await runProblemNudgeApnsSender(now, { apnsClient });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(prismaMock.nudgeDelivery.create).not.toHaveBeenCalled();
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
  });

  it('accepts stable recording scopes independently of notification permission', async () => {
    prismaMock.profile.findUnique.mockResolvedValueOnce({ metadata: { consent_scope: ['intervention_log', 'other'] } })
      .mockResolvedValue({ metadata: { consent_scope: ['other', 'intervention_log'] } });
    const apnsClient = acceptedClient();
    await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    prismaMock.userSetting.findUnique.mockResolvedValue({ notificationsEnabled: false });
    await runProblemNudgeApnsSender(new Date('2026-02-13T12:30:00Z'), { apnsClient });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
  });

  it.each([null, { metadata: { consent_scope: [] } }, { metadata: { consent_scope: [''] } }])('suppresses a deleted or withdrawn profile before inference', async profile => {
    prismaMock.profile.findUnique.mockResolvedValue(profile);
    const apnsClient = acceptedClient();
    await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(fetchUrls).toEqual([]);
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
  });

  it.each(['timezone', 'token', 'scope', 'child'])('does not dispatch after a change at reservation: %s', async change => {
    const apnsClient = acceptedClient();
    prismaMock.profile.findUnique.mockResolvedValue({ metadata: { consent_scope: ['push', 'other'] } });
    prismaMock.nudgeDelivery.updateMany.mockImplementationOnce(async () => {
      if (change === 'timezone') prismaMock.userSetting.findUnique.mockResolvedValue({ notificationsEnabled: true, timezone: 'Asia/Tokyo' });
      if (change === 'token') prismaMock.pushToken.findFirst.mockResolvedValue(null);
      if (change === 'scope') prismaMock.profile.findUnique.mockResolvedValue({ metadata: { consent_scope: ['push'] } });
      if (change === 'child') prismaMock.nudgeDeliverySend.updateMany.mockResolvedValue({ count: 0 });
      return { count: 1 };
    });
    await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(prismaMock.nudgeDelivery.updateMany).toHaveBeenCalled();
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
  });

  it('does not journal an assignment when consent is withdrawn during inference', async () => {
    const apnsClient = acceptedClient();
    prismaMock.profile.findUnique.mockResolvedValue({ metadata: { consent_scope: ['push'] } });
    fetchSpy.mockImplementationOnce(async (_, options) => {
      prismaMock.profile.findUnique.mockResolvedValue({ metadata: { consent_scope: [] } });
      return new Response(JSON.stringify(managerDecisionResponse(options.body)));
    });
    await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(prismaMock.nudgeDelivery.create).not.toHaveBeenCalled();
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
  });

  it('cannot reuse a queued decision from before a partial withdrawal', async () => {
    const { deliveries } = useDurableSendState();
    const apnsClient = acceptedClient();
    const now = new Date('2026-02-13T08:00:00Z');
    prismaMock.profile.findUnique.mockResolvedValue({ metadata: { consent_scope: ['push', 'other'] } });
    prismaMock.nudgeDelivery.updateMany.mockResolvedValueOnce({ count: 0 });
    await runProblemNudgeApnsSender(now, { apnsClient });
    expect(deliveries.size).toBe(1);
    prismaMock.profile.findUnique.mockResolvedValue({ metadata: { consent_scope: ['push'] } });
    await runProblemNudgeApnsSender(now, { apnsClient });
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
  });

  it('bounds pending acceptance reports without retrying them', async () => {
    prismaMock.pushToken.findMany.mockResolvedValue(['a', 'b', 'c', 'd'].map(id => ({
      id, deviceId: id, profileId: id, token: id.repeat(64), updatedAt: new Date(0),
    })));
    let active = 0;
    let peak = 0;
    let reports = 0;
    fetchSpy.mockImplementation(async (url, options) => {
      if (url.endsWith('/push-decisions')) return new Response(JSON.stringify(managerDecisionResponse(options.body)));
      reports++;
      peak = Math.max(peak, ++active);
      await new Promise(resolve => setImmediate(resolve));
      active--;
      throw new Error('offline');
    });
    const apnsClient = acceptedClient();
    const out = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(out).toMatchObject({ sent: 4, failed: 0 });
    expect({ peak, active, reports }).toEqual({ peak: 2, active: 0, reports: 4 });
  });

  it.each([
    [undefined, ['push']],
    [['push'], ['push', 'other']],
  ])('does not infer under a changed scope then dispatch under the initial scope %j', async (initial, during) => {
    const profile = consent_scope => ({ metadata: { consent_scope } });
    prismaMock.profile.findUnique.mockResolvedValueOnce(profile(initial))
      .mockResolvedValueOnce(profile(during)).mockResolvedValue(profile(initial));
    const apnsClient = acceptedClient();
    await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
    expect(fetchUrls).toEqual([]);
  });

  it('suppresses a settings row that appears before the claim and then disappears', async () => {
    prismaMock.userSetting.findUnique.mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ notificationsEnabled: true, timezone: 'UTC', language: 'en' })
      .mockResolvedValue(null);
    const apnsClient = acceptedClient();
    await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
  });

  it('does not reuse a decision on another device after observing an opt-out', async () => {
    const apnsClient = acceptedClient();
    const enabled = { notificationsEnabled: true, timezone: 'UTC', language: 'en' };
    prismaMock.pushToken.findMany.mockResolvedValue(['a', 'b'].map(id => ({
      id, deviceId: id, profileId: PROFILE_ID, token: id.repeat(64), updatedAt: new Date(0),
    })));
    prismaMock.userSetting.findUnique.mockResolvedValueOnce(enabled)
      .mockResolvedValueOnce({ ...enabled, notificationsEnabled: false }).mockResolvedValue(enabled);
    await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
  });

  it('can claim the unsent final notice in the new timezone at the next eligible slot', async () => {
    const { deliveries } = useDurableSendState();
    const apnsClient = acceptedClient();
    prismaMock.profile.findUnique.mockResolvedValue({ lastActiveAt: new Date('2026-02-01T08:00:00Z') });
    const original = { notificationsEnabled: true, timezone: 'UTC', language: 'en' };
    prismaMock.userSetting.findUnique.mockResolvedValueOnce(original).mockResolvedValueOnce(original)
      .mockResolvedValue({ notificationsEnabled: true, timezone: 'Asia/Tokyo', language: 'ja' });
    await runAt(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
    expect([...deliveries.values()][0].status).toBe('queued');
    await runAt(new Date('2026-02-13T08:30:00Z'), { apnsClient });
    await runAt(new Date('2026-02-13T12:30:00Z'), { apnsClient });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    expect(deliveries.size).toBe(1);
    expect([...deliveries.values()][0]).toMatchObject({ status: 'sent', timezone: 'Asia/Tokyo', lang: 'ja' });
  });

  it('limits an invalid-token update to the registration that was rejected', async () => {
    const apnsClient = acceptedClient();
    const now = new Date('2026-02-13T08:00:00Z');
    prismaMock.pushToken.findMany.mockResolvedValue([tokenAt(now)]);
    apnsClient.sendAlert.mockRejectedValue(new ApnsError({ status: 410, reason: 'Unregistered' }));
    await runProblemNudgeApnsSender(now, { apnsClient });
    expect(prismaMock.pushToken.update).not.toHaveBeenCalled();
    expect(prismaMock.pushToken.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: 'ptok-1', deviceId: 'device-1', profileId: PROFILE_ID,
        token: 'a'.repeat(64), updatedAt: { gte: now, lt: new Date(now.getTime() + 1) } }),
    }));
  });

  it('sends one affirmation at the exact pro slot and does not send off-minute', async () => {
    const apnsClient = acceptedClient();
    const due = new Date('2026-02-13T08:00:00.000Z');
    const out = await runProblemNudgeApnsSender(due, { apnsClient });
    expect(out).toMatchObject({ ok: true, sent: 1, failed: 0, queued: 1 });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    const sent = apnsClient.sendAlert.mock.calls[0][0];
    expect(sent.deviceToken).toBe('a'.repeat(64));
    expect(sent.payload.scheduledTime).toBe('08:00');
    expect(sent.payload.aps.category).toBe('AFFIRMATION');
    expect(sent.payload.problemType).toBeUndefined();
    expect(prismaMock.nudgeDelivery.create).toHaveBeenCalledTimes(1);
    expect(prismaMock.nudgeDeliverySend.create).toHaveBeenCalledTimes(1);

    apnsClient.sendAlert.mockClear();
    const missed = await runProblemNudgeApnsSender(new Date('2026-02-13T08:01:00.000Z'), { apnsClient });
    expect(missed).toMatchObject({ ok: true, sent: 0, failed: 0 });
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
  });

  it('does not call the provider a second time for a delivery already marked sent', async () => {
    const { sends } = useDurableSendState();
    const apnsClient = acceptedClient();
    const nowUtc = new Date('2026-02-13T08:00:00.000Z');

    const first = await runProblemNudgeApnsSender(nowUtc, { apnsClient });
    expect(first.sent).toBe(1);
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    expect([...sends.values()].some(row => row.status === 'sent')).toBe(true);

    const second = await runProblemNudgeApnsSender(nowUtc, { apnsClient });
    expect(second.sent).toBe(0);
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
  });

  it('does not call the provider when the profile slot claim loses', async () => {
    prismaMock.nudgeDelivery.updateMany.mockResolvedValue({ count: 0 });
    const apnsClient = acceptedClient();
    const out = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00.000Z'), { apnsClient });
    expect(out).toMatchObject({ ok: true, sent: 0, failed: 0 });
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
    expect(posthogUrls()).toEqual([]);
  });

  it('claims the parent delivery once, so a second device does not get a second provider call', async () => {
    prismaMock.pushToken.findMany.mockResolvedValue([
      { id: 'ptok-1', profileId: PROFILE_ID, deviceId: 'device-1', token: 'a'.repeat(64), updatedAt: new Date(0) },
      { id: 'ptok-2', profileId: PROFILE_ID, deviceId: 'device-2', token: 'b'.repeat(64), updatedAt: new Date(0) },
    ]);
    useDurableSendState();
    const apnsClient = acceptedClient();
    const out = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00.000Z'), { apnsClient });
    expect(out).toMatchObject({ ok: true, sent: 1, failed: 0 });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);

    const again = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00.000Z'), { apnsClient });
    expect(again.sent).toBe(0);
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
  });

  it('free plan sends the fixed 14:00 slot once and does not send a pro-only slot', async () => {
    getEntitlementState.mockResolvedValue({ plan: 'free', status: 'active', currentPeriodEnd: null });
    const apnsClient = acceptedClient();
    const out = await runProblemNudgeApnsSender(new Date('2026-02-13T14:00:00.000Z'), { apnsClient });
    expect(out).toMatchObject({ ok: true, sent: 1, failed: 0 });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    expect(apnsClient.sendAlert.mock.calls[0][0].payload.scheduledTime).toBe('14:00');

    apnsClient.sendAlert.mockClear();
    const proOnly = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00.000Z'), { apnsClient });
    expect(proOnly.sent).toBe(0);
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
  });

  it('does not create a fourth free delivery when the daily cap is already full', async () => {
    getEntitlementState.mockResolvedValue({ plan: 'free', status: 'active', currentPeriodEnd: null });
    prismaMock.nudgeDelivery.count.mockResolvedValue(3);
    const apnsClient = acceptedClient();
    const out = await runProblemNudgeApnsSender(new Date('2026-02-13T09:00:00.000Z'), { apnsClient });
    expect(out).toMatchObject({ ok: true, sent: 0, queued: 0, failed: 0 });
    expect(prismaMock.nudgeDelivery.create).not.toHaveBeenCalled();
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
  });

  it('keeps the free cap across the three fixed slots and does not resend them', async () => {
    getEntitlementState.mockResolvedValue({ plan: 'free', status: 'active', currentPeriodEnd: null });
    const { deliveries } = useDurableSendState();
    const apnsClient = acceptedClient();
    for (const stamp of ['2026-02-13T09:00:00.000Z', '2026-02-13T14:00:00.000Z', '2026-02-13T20:00:00.000Z']) {
      await runProblemNudgeApnsSender(new Date(stamp), { apnsClient });
    }
    expect(deliveries.size).toBe(3);
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(3);

    await runProblemNudgeApnsSender(new Date('2026-02-13T09:00:00.000Z'), { apnsClient });
    await runProblemNudgeApnsSender(new Date('2026-02-13T12:30:00.000Z'), { apnsClient });
    expect(deliveries.size).toBe(3);
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(3);
  });

  it('still sends the free slot when entitlement lookup fails, and does not send extra slots', async () => {
    getEntitlementState.mockRejectedValue(new Error('db down'));
    const apnsClient = acceptedClient();
    const out = await runProblemNudgeApnsSender(new Date('2026-02-13T14:00:00.000Z'), { apnsClient });
    expect(out).toMatchObject({ ok: true, sent: 1, failed: 0 });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);

    apnsClient.sendAlert.mockClear();
    const extra = await runProblemNudgeApnsSender(new Date('2026-02-13T12:30:00.000Z'), { apnsClient });
    expect(extra.sent).toBe(0);
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
  });

  it('keeps the profile reservation after an unknown response across devices and ticks', async () => {
    const { deliveries } = useDurableSendState();
    prismaMock.pushToken.findMany.mockResolvedValue(['a','b'].map(ch => ({
      id: ch, deviceId: ch, updatedAt: new Date(0), profileId: PROFILE_ID, token: ch.repeat(64),
    })));
    const apnsClient = acceptedClient();
    apnsClient.sendAlert.mockRejectedValueOnce(Object.assign(new Error(), { code: 'APNS_ACCEPTANCE_UNKNOWN' }));
    const now = new Date('2026-02-13T08:00:00Z');
    const out = await runProblemNudgeApnsSender(now, { apnsClient });
    await runProblemNudgeApnsSender(now, { apnsClient });
    expect(out).toMatchObject({ sent: 0, failed: 0 });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    expect([...deliveries.values()][0].status).toBe('sending');
    expect(prismaMock.pushToken.update).not.toHaveBeenCalled();
    expect(prismaMock.pushToken.updateMany).not.toHaveBeenCalled();
    expect(fetchUrls.some(url => url.includes('push-observations'))).toBe(false);
  });

  it('records one provider failure and does not hammer APNs inside the backoff window', async () => {
    const apnsClient = {
      sendAlert: vi.fn().mockRejectedValue(new ApnsError({ status: 403, reason: 'BadTopic' })),
    };
    const nowUtc = new Date('2026-02-13T08:00:00.000Z');
    const out = await runProblemNudgeApnsSender(nowUtc, { apnsClient });
    expect(out).toMatchObject({ ok: true, sent: 0, failed: 1 });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    expect(prismaMock.nudgeDeliverySend.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'failed' }) })
    );
    expect(posthogUrls()).toEqual([]);

    apnsClient.sendAlert.mockClear();
    prismaMock.nudgeDeliverySend.findUnique.mockResolvedValue({
      id: 'send-1',
      status: 'failed',
      nextAttemptAt: new Date(nowUtc.getTime() + 5 * 60 * 1000),
      attemptCount: 1,
    });
    const retry = await runProblemNudgeApnsSender(nowUtc, { apnsClient });
    expect(retry).toMatchObject({ ok: true, sent: 0, failed: 0 });
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
    expect(posthogUrls()).toEqual([]);
  });

  it('does not send when notifications are off or Manager declines', async () => {
    const apnsClient = acceptedClient();
    prismaMock.userSetting.findUnique.mockResolvedValueOnce({
      notificationsEnabled: false,
      timezone: 'UTC',
      language: 'en',
    });
    const disabled = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00.000Z'), { apnsClient });
    expect(disabled.sent).toBe(0);
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();

    decisionPatch = { send: false };
    const declined = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00.000Z'), { apnsClient });
    expect(declined.sent).toBe(0);
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
    expect(posthogUrls()).toEqual([]);
  });

  it.each([
    ['disabled', { notificationsEnabled: false }],
    ['removed', null],
  ])('suppresses dispatch when settings are %s while Manager works', async (_, latest) => {
    process.env.POSTHOG_API_KEY = 'phc_synthetic';
    prismaMock.userSetting.findUnique
      .mockResolvedValueOnce({ notificationsEnabled: true, timezone: 'UTC', language: 'en' })
      .mockResolvedValueOnce(latest);
    const apnsClient = acceptedClient();
    const result = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(fetchUrls.some(url => url.endsWith('/manager/push-decisions'))).toBe(true);
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
    expect(result.sent).toBe(0);
    expect(prismaMock.nudgeDelivery.updateMany).not.toHaveBeenCalled();
    expect(fetchUrls.some(url => url.endsWith('/manager/push-observations'))).toBe(false);
    expect(posthogUrls()).toEqual([]);
  });

  it('fails closed when the last settings lookup fails', async () => {
    prismaMock.userSetting.findUnique
      .mockResolvedValueOnce({ notificationsEnabled: true, timezone: 'UTC', language: 'en' })
      .mockRejectedValueOnce(new Error('settings unavailable'));
    const apnsClient = acceptedClient();
    const result = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
    expect(result).toMatchObject({ sent: 0, failed: 1 });
    expect(prismaMock.nudgeDelivery.updateMany).not.toHaveBeenCalled();
  });

  it('checks updated settings even for the last inactivity notice', async () => {
    process.env.NUDGE_STOP_AFTER_7D_INACTIVE = '1';
    prismaMock.profile.findUnique.mockResolvedValue({ lastActiveAt: new Date('2026-02-01T08:00:00Z') });
    prismaMock.userSetting.findUnique
      .mockResolvedValueOnce({ notificationsEnabled: true, timezone: 'UTC', language: 'en' })
      .mockResolvedValueOnce({ notificationsEnabled: false });
    const apnsClient = acceptedClient();
    await runAt(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
    expect(prismaMock.userSetting.findUnique).toHaveBeenCalledTimes(2);
    expect(prismaMock.nudgeDelivery.updateMany).not.toHaveBeenCalled();
  });

  it('ties the slot claim to the same profile and active token in the original environment', async () => {
    const apnsClient = acceptedClient();
    prismaMock.nudgeDelivery.updateMany.mockResolvedValueOnce({ count: 0 });
    await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(prismaMock.nudgeDelivery.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        profileId: PROFILE_ID,
        sends: { some: { id: 'send-1', pushToken: {
          id: 'ptok-1', env: 'dev', profileId: PROFILE_ID, disabledAt: null, token: 'a'.repeat(64),
          deviceId: 'device-1', updatedAt: { gte: new Date(0), lt: new Date(1) },
        } } },
      }),
    }));
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
  });

  it('preserves the no-settings default for an unchanged device', async () => {
    prismaMock.userSetting.findUnique.mockResolvedValue(null);
    const apnsClient = acceptedClient();
    await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
  });

  it('stops a stored decision on the second device if notifications changed after a rejection', async () => {
    const first = { id: 'ptok-1', profileId: PROFILE_ID, token: 'a'.repeat(64), updatedAt: new Date(0) };
    const second = { ...first, id: 'ptok-2', token: 'b'.repeat(64) };
    prismaMock.pushToken.findMany.mockResolvedValue([first, second]);
    useDurableSendState();
    const apnsClient = acceptedClient();
    apnsClient.sendAlert.mockImplementationOnce(async () => {
      prismaMock.userSetting.findUnique.mockResolvedValue({ notificationsEnabled: false });
      throw new ApnsError({ status: 410, reason: 'Unregistered' });
    });
    const out = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(out).toMatchObject({ sent: 0, failed: 1 });
    expect(fetchUrls.filter(url => url.endsWith('/manager/push-decisions'))).toHaveLength(1);
    expect(prismaMock.userSetting.findUnique).toHaveBeenCalledTimes(4);
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    expect(apnsClient.sendAlert.mock.calls[0][0].deviceToken).toBe(first.token);
  });

  it('emits notification_sent only after the provider call and both sent journal writes', async () => {
    process.env.POSTHOG_API_KEY = 'phc_synthetic';
    const events = [];
    prismaMock.nudgeDeliverySend.update.mockImplementation(async ({ data }) => {
      events.push(`send-journal:${data.status}`);
      return {};
    });
    prismaMock.nudgeDelivery.update.mockImplementation(async ({ data }) => {
      events.push(`parent-journal:${data.status}`);
      return {};
    });
    let captured;
    posthogImpl = async (_href, options) => {
      events.push('telemetry');
      captured = JSON.parse(options.body);
      return { ok: true, status: 200 };
    };
    const apnsClient = {
      sendAlert: vi.fn().mockImplementation(async () => {
        events.push('provider');
        return { ok: true, apnsId: 'apns-1' };
      }),
    };

    const out = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00.000Z'), { apnsClient });
    expect(out).toMatchObject({ ok: true, sent: 1, failed: 0 });
    expect(events).toEqual(['provider', 'send-journal:sent', 'parent-journal:sent', 'telemetry']);
    expect(captured.event).toBe('notification_sent');
    expect(captured.distinct_id).toBe(PROFILE_ID);
    expect(captured.properties.event_scope).toBe('APNS_PROVIDER_ACCEPTED');
    expect(captured.properties.slot).toBe('08:00');
    expect(captured.properties).toHaveProperty('quote_id', null);
    expect(captured.properties.$process_person_profile).toBe(false);
    expect(captured.properties.device_token).toBeUndefined();
    expect(captured.properties.opened).toBeUndefined();
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
  });

  it('accepted send is sent:1 failed:0, emits once, and the next run does not retry', async () => {
    process.env.POSTHOG_API_KEY = 'phc_synthetic';
    const { sends } = useDurableSendState();
    let captures = 0;
    posthogImpl = async (_href, options) => {
      captures += 1;
      JSON.parse(options.body);
      return { ok: true, status: 200 };
    };
    const apnsClient = acceptedClient();
    const nowUtc = new Date('2026-02-13T08:00:00.000Z');

    const first = await runProblemNudgeApnsSender(nowUtc, { apnsClient });
    expect(first).toMatchObject({ ok: true, sent: 1, failed: 0 });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    expect(captures).toBe(1);
    expect([...sends.values()].every(row => row.status === 'sent')).toBe(true);

    const second = await runProblemNudgeApnsSender(nowUtc, { apnsClient });
    expect(second).toMatchObject({ ok: true, sent: 0, failed: 0 });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    expect(captures).toBe(1);
  });

  it('makes no PostHog HTTP request when POSTHOG_API_KEY is missing', async () => {
    delete process.env.POSTHOG_API_KEY;
    posthogImpl = async () => {
      throw new Error('posthog must not be called');
    };
    const apnsClient = acceptedClient();
    const out = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00.000Z'), { apnsClient });
    expect(out).toMatchObject({ ok: true, sent: 1, failed: 0 });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    expect(posthogUrls()).toEqual([]);
  });

  it('swallows analytics transport failure without a second provider call', async () => {
    process.env.POSTHOG_API_KEY = 'phc_synthetic';
    posthogImpl = async () => {
      throw new Error('posthog offline');
    };
    const apnsClient = acceptedClient();
    const out = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00.000Z'), { apnsClient });
    expect(out).toMatchObject({ ok: true, sent: 1, failed: 0 });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    expect(prismaMock.nudgeDeliverySend.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'sent' }) })
    );
    expect(prismaMock.nudgeDelivery.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: 'sent' }) })
    );
  });

  it('does not emit telemetry when a journal write fails after APNs acceptance', async () => {
    process.env.POSTHOG_API_KEY = 'phc_synthetic';
    posthogImpl = async () => {
      throw new Error('posthog must not be called');
    };
    prismaMock.nudgeDelivery.update
      .mockRejectedValueOnce(new Error('parent journal down'))
      .mockResolvedValue({});
    const apnsClient = acceptedClient();
    const out = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00.000Z'), { apnsClient });
    expect(out).toMatchObject({ ok: true, sent: 1, failed: 0 });
    expect(fetchUrls.filter(url => url.includes('/manager/push-observations'))).toHaveLength(1);
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    expect(posthogUrls()).toEqual([]);
  });

  it('skips the provider when Manager is unavailable', async () => {
    delete process.env.MANAGER_PRODUCT_URL;
    delete process.env.MANAGER_SENDER_TOKEN;
    const apnsClient = acceptedClient();
    const out = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00.000Z'), { apnsClient });
    expect(out).toMatchObject({ ok: true, sent: 0, failed: 0 });
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
    expect(fetchUrls).toEqual([]);
    expect(posthogUrls()).toEqual([]);
  });

  const FINAL_NOTICE = "These reminders don't seem to be working, so we'll stop for now";

  function tokenAt(updatedAt) {
    return {
      id: 'ptok-1', profileId: PROFILE_ID, deviceId: 'device-1', token: 'a'.repeat(64),
      updatedAt, createdAt: updatedAt,
    };
  }

  it('still sends the usual nudge to someone who opened the app within 7 days', async () => {
    process.env.NUDGE_STOP_AFTER_7D_INACTIVE = '1';
    process.env.POSTHOG_API_KEY = 'phc_synthetic';
    const captured = [];
    posthogImpl = async (_href, options) => {
      captured.push(JSON.parse(options.body));
      return { ok: true, status: 200 };
    };
    // Defect 1: activity comes from profile.lastActiveAt, not push-token refresh time.
    prismaMock.pushToken.findMany.mockResolvedValue([
      tokenAt(new Date('2026-01-01T08:00:00.000Z')),
    ]);
    prismaMock.profile.findUnique.mockResolvedValue({ lastActiveAt: new Date('2026-02-12T08:00:00.000Z') });
    const apnsClient = acceptedClient();

    const morning = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00.000Z'), { apnsClient });
    const midday = await runProblemNudgeApnsSender(new Date('2026-02-13T12:30:00.000Z'), { apnsClient });

    expect(morning).toMatchObject({ ok: true, sent: 1 });
    expect(midday).toMatchObject({ ok: true, sent: 1 });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(2);
    for (const call of apnsClient.sendAlert.mock.calls) {
      expect(call[0].payload.aps.alert.body).toBe('A short line.');
    }
    expect(captured).toHaveLength(2);
    for (const event of captured) {
      expect(event.event).toBe('notification_sent');
      expect(event.properties.final_notice).toBeUndefined();
      expect(event.properties.days_since_app_open).toBe(1);
    }
  });

  it('sends a 7-day-inactive user one final notice and then nothing', async () => {
    process.env.NUDGE_STOP_AFTER_7D_INACTIVE = '1';
    process.env.POSTHOG_API_KEY = 'phc_synthetic';
    const captured = [];
    posthogImpl = async (_href, options) => {
      captured.push(JSON.parse(options.body));
      return { ok: true, status: 200 };
    };
    const stale = new Date('2026-02-05T08:00:00.000Z');
    prismaMock.pushToken.findMany.mockResolvedValue([
      tokenAt(stale),
      { id: 'ptok-2', profileId: PROFILE_ID, deviceId: 'device-2', token: 'b'.repeat(64), updatedAt: stale, createdAt: stale },
    ]);
    prismaMock.profile.findUnique.mockResolvedValue({ lastActiveAt: stale });
    let noticeSent = false;
    prismaMock.nudgeDelivery.findFirst.mockImplementation(async ({ where }) => {
      if (where?.problemType === 'inactivity_final_notice' && where?.status?.in?.includes('sent')) {
        return noticeSent ? { id: 'final-1' } : null;
      }
      return null;
    });
    prismaMock.nudgeDelivery.update.mockImplementation(async ({ data }) => {
      if (data?.status === 'sent') noticeSent = true;
      return {};
    });
    const apnsClient = acceptedClient();

    const first = await runAt(new Date('2026-02-13T08:00:00.000Z'), { apnsClient });
    expect(first).toMatchObject({ ok: true, sent: 1, failed: 0 });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    const sent = apnsClient.sendAlert.mock.calls[0][0];
    expect(sent.payload.aps.alert.body).toBe(FINAL_NOTICE);
    expect(sent.payload.aps.alert.title).toBeTruthy();
    expect(fetchUrls.filter(href => href.includes('/manager/push-decisions'))).toEqual([]);
    expect(captured).toHaveLength(1);
    expect(captured[0].properties.final_notice).toBe(true);
    expect(captured[0].properties.days_since_app_open).toBeGreaterThanOrEqual(7);
    expect(prismaMock.nudgeDelivery.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        problemType: 'inactivity_final_notice',
        messageBody: FINAL_NOTICE,
      }),
    }));

    const again = await runAt(new Date('2026-02-13T12:30:00.000Z'), { apnsClient });
    const nextDay = await runAt(new Date('2026-02-14T08:00:00.000Z'), { apnsClient });
    expect(again).toMatchObject({ ok: true, sent: 0 });
    expect(nextDay).toMatchObject({ ok: true, sent: 0 });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    expect(captured).toHaveLength(1);
  });

  it('keeps the old sender when the 7-day stop flag is off', async () => {
    process.env.NUDGE_STOP_AFTER_7D_INACTIVE = '0';
    process.env.POSTHOG_API_KEY = 'phc_synthetic';
    const captured = [];
    posthogImpl = async (_href, options) => {
      captured.push(JSON.parse(options.body));
      return { ok: true, status: 200 };
    };
    prismaMock.pushToken.findMany.mockResolvedValue([
      tokenAt(new Date('2026-02-01T08:00:00.000Z')),
    ]);
    prismaMock.profile.findUnique.mockResolvedValue({ lastActiveAt: new Date('2026-02-01T08:00:00.000Z') });
    const apnsClient = acceptedClient();

    const first = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00.000Z'), { apnsClient });
    const nextDay = await runProblemNudgeApnsSender(new Date('2026-02-14T08:00:00.000Z'), { apnsClient });

    expect(first).toMatchObject({ ok: true, sent: 1 });
    expect(nextDay).toMatchObject({ ok: true, sent: 1 });
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(2);
    for (const call of apnsClient.sendAlert.mock.calls) {
      expect(call[0].payload.aps.alert.body).toBe('A short line.');
    }
    expect(fetchUrls.filter(href => href.includes('/manager/push-decisions'))).toHaveLength(2);
    expect(captured.every(event => event.properties.final_notice === undefined)).toBe(true);
    expect(captured.every(event => event.properties.days_since_app_open >= 7)).toBe(true);
  });

  // Defect 2: APNs accept + crash before journal must not double-send on lease reclaim.
  it('never retries the final notice after acceptance followed by journal failure', async () => {
    process.env.NUDGE_STOP_AFTER_7D_INACTIVE = '1';
    prismaMock.profile.findUnique.mockResolvedValue({ lastActiveAt: new Date('2026-02-01T08:00:00Z') });
    const { deliveries } = useDurableSendState();
    prismaMock.nudgeDeliverySend.update.mockRejectedValueOnce(new Error('journal unavailable'));
    const apnsClient = acceptedClient();
    apnsClient.sendAlert.mockImplementation(async ({ apnsIdempotencyKey }) => {
      const reservation = [...deliveries.values()][0];
      expect(reservation.status).toBe('sending');
      expect(apnsIdempotencyKey).toBe(reservation.id);
      return { ok: true, apnsId: 'apns-1' };
    });

    const first = await runAt(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(first).toMatchObject({ sent: 1, failed: 0 });
    const later = await runAt(new Date('2026-02-13T12:30:00Z'), { apnsClient });
    expect(later.sent).toBe(0);
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);
    expect([...deliveries.values()][0].status).toBe('sending');
  });

  // Defect 3: first-device APNs rejection must continue to the next device.
  it('tries the next device after a definite APNs rejection with the same slot key', async () => {
    process.env.NUDGE_STOP_AFTER_7D_INACTIVE = '1';
    const stale = new Date('2026-02-01T08:00:00Z');
    prismaMock.profile.findUnique.mockResolvedValue({ lastActiveAt: stale });
    const first = tokenAt(stale);
    const second = { ...first, id: 'ptok-2', token: 'b'.repeat(64) };
    prismaMock.pushToken.findMany.mockResolvedValue([first, second]);
    useDurableSendState();
    const apnsClient = acceptedClient();
    apnsClient.sendAlert.mockRejectedValueOnce(new ApnsError({ status: 410, reason: 'Unregistered' }));

    const out = await runProblemNudgeApnsSender(new Date('2026-02-13T08:00:00Z'), { apnsClient });
    expect(out).toMatchObject({ sent: 1, failed: 1 });
    const attempts = apnsClient.sendAlert.mock.calls.map(([input]) => input);
    expect(attempts.map(input => input.deviceToken)).toEqual([first.token, second.token]);
    expect(attempts[0].apnsIdempotencyKey).toBe(attempts[1].apnsIdempotencyKey);
  });

  function useDurableSendState() {
    const deliveries = new Map();
    const sends = new Map();
    let sendSeq = 0;

    prismaMock.nudgeDelivery.findFirst.mockImplementation(async ({ where }) => {
      if (where.status) {
        return [...deliveries.values()].find(row => row.profileId === where.profileId
          && row.problemType === where.problemType && where.status.in.includes(row.status)) || null;
      }
      const key = deliveryKey(where);
      const row = deliveries.get(key);
      return row ? { ...row } : null;
    });
    prismaMock.nudgeDelivery.create.mockImplementation(async ({ data }) => {
      const row = { status: 'queued', ...data };
      deliveries.set(deliveryKey(data), row);
      return { id: row.id };
    });
    prismaMock.nudgeDelivery.count.mockImplementation(async ({ where }) => {
      let count = 0;
      for (const row of deliveries.values()) {
        if (row.profileId === where.profileId && row.problemType === where.problemType
          && row.deliveryDayLocal.getTime() === where.deliveryDayLocal.getTime()) count += 1;
      }
      return count;
    });
    prismaMock.nudgeDelivery.updateMany.mockImplementation(async ({ where, data }) => {
      const row = [...deliveries.values()].find(item => item.id === where.id &&
        (where.status.in ? where.status.in.includes(item.status) : where.status === item.status) &&
        ['timezone', 'lang', 'messageTitle'].every(key => !(key in where) || item[key] === where[key]));
      if (!row) return { count: 0 };
      Object.assign(row, data);
      return { count: 1 };
    });
    prismaMock.nudgeDelivery.update.mockImplementation(async ({ where, data }) => {
      const row = [...deliveries.values()].find(item => item.id === where.id);
      if (row) Object.assign(row, data);
      return {};
    });
    prismaMock.nudgeDeliverySend.findUnique.mockImplementation(async ({ where }) => {
      const id = where.deliveryId_pushTokenId;
      const row = sends.get(`${id.deliveryId}|${id.pushTokenId}`);
      return row ? { ...row } : null;
    });
    prismaMock.nudgeDeliverySend.create.mockImplementation(async ({ data }) => {
      const row = { id: `send-${++sendSeq}`, status: 'queued', nextAttemptAt: null, attemptCount: 0, ...data };
      sends.set(`${data.deliveryId}|${data.pushTokenId}`, row);
      return { ...row };
    });
    prismaMock.nudgeDeliverySend.updateMany.mockImplementation(async ({ where, data }) => {
      const row = [...sends.values()].find(item => item.id === where.id);
      if (!row || !(where.status.in ? where.status.in.includes(row.status) : where.status === row.status)) return { count: 0 };
      row.status = data.status;
      row.nextAttemptAt = data.nextAttemptAt;
      row.error = data.error;
      if (data.attemptCount?.increment) row.attemptCount += data.attemptCount.increment;
      return { count: 1 };
    });
    prismaMock.nudgeDeliverySend.update.mockImplementation(async ({ where, data }) => {
      const row = [...sends.values()].find(item => item.id === where.id);
      if (row) Object.assign(row, data);
      return {};
    });
    return { deliveries, sends };
  }
});

function deliveryKey(row) {
  return `${row.profileId}|${row.problemType}|${row.scheduledTime}|${row.deliveryDayLocal.toISOString()}`;
}
