import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../services/subscriptionStore.js', () => ({
  getEntitlementState: vi.fn(async () => ({ plan: 'free', status: 'active', currentPeriodEnd: null })),
}));

vi.mock('../../services/analytics/posthogCapture.js', () => ({
  captureEvent: vi.fn(async () => true),
}));

import { prismaMock } from '../../test/setup.js';

import { runProblemNudgeApnsSender } from '../problemNudgeApnsSenderJob.js';
import { ApnsError } from '../../services/apns/apnsClient.js';
import { captureEvent } from '../../services/analytics/posthogCapture.js';

const PROFILE_ID = '00000000-0000-0000-0000-000000000001';
const SEND_ROW_ID = 'send-row-1';
const DELIVERY_ID = 'delivery-1';

// Mirrors pushDecisionId() in the job so the test asserts the join key, not a copy of it.
function pushDecisionId(profileId, day, slot) {
  const hex = createHash('sha256').update(JSON.stringify([profileId, day, slot])).digest('hex');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-4${hex.slice(13,16)}-a${hex.slice(17,20)}-${hex.slice(20,32)}`;
}

function sentEvents() {
  return captureEvent.mock.calls.filter(([arg]) => arg?.event === 'notification_sent').map(([arg]) => arg);
}

function suppressedEvents() {
  return captureEvent.mock.calls.filter(([arg]) => arg?.event === 'notification_suppressed').map(([arg]) => arg);
}

function seedSnapshot(decision) {
  prismaMock.nudgeDelivery.findFirst.mockResolvedValue({
    id: DELIVERY_ID,
    messageTitle: 'Anicca',
    messageBody: decision.chosen.text,
    messageDetail: JSON.stringify(decision),
  });
}

describe('runProblemNudgeApnsSender analytics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.PUSH_ENV = 'dev';
    process.env.APNS_ENDPOINT = 'development';

    prismaMock.$executeRaw.mockResolvedValue(0);
    prismaMock.$transaction.mockImplementation(async fn => fn(prismaMock));

    prismaMock.pushToken.findMany.mockResolvedValue([
      { id: 'ptok-1', profileId: PROFILE_ID, deviceId: 'device-1', token: 'a'.repeat(64) },
    ]);
    prismaMock.userSetting.findUnique.mockResolvedValue({
      notificationsEnabled: true,
      timezone: 'UTC',
      language: 'en',
    });
    prismaMock.nudgeDeliverySend.findUnique.mockResolvedValue(null);
    prismaMock.nudgeDeliverySend.create.mockResolvedValue({ id: SEND_ROW_ID, status: 'queued', nextAttemptAt: null, attemptCount: 0 });
    prismaMock.nudgeDeliverySend.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.nudgeDeliverySend.update.mockResolvedValue({});
    prismaMock.nudgeDelivery.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.nudgeDelivery.update.mockResolvedValue({});
    prismaMock.pushToken.update.mockResolvedValue({});
  });

  it('captures notification_sent with nudge_id, variant and local_hour after a 2xx APNs send', async () => {
    const decision = {
      delivery_id: pushDecisionId(PROFILE_ID, '2026-02-13', '09:00'),
      backend: 'manager-v1',
      policy_version: 'manager-generated-v1',
      send: true,
      assigned_probability: 0.72,
      chosen: { text: 'You are allowed to begin again.' },
    };
    seedSnapshot(decision);

    const apnsClient = { sendAlert: vi.fn().mockResolvedValue({ ok: true, apnsId: 'apns-1' }) };
    const nowUtc = new Date('2026-02-13T09:00:00.000Z');

    const out = await runProblemNudgeApnsSender(nowUtc, { apnsClient });
    expect(out.ok).toBe(true);
    expect(apnsClient.sendAlert).toHaveBeenCalledTimes(1);

    const sent = sentEvents();
    expect(sent).toHaveLength(1);
    expect(sent[0].distinctId).toBe(PROFILE_ID);
    expect(sent[0].properties).toEqual(
      expect.objectContaining({
        nudge_id: pushDecisionId(PROFILE_ID, '2026-02-13', '09:00'),
        variant: 0,
        local_hour: 9,
        delivery_id: DELIVERY_ID,
        decision_source: 'manager',
        assigned_probability: 0.72,
        apns_status: 200,
      })
    );
    expect(suppressedEvents()).toHaveLength(0);
  });

  it('captures notification_suppressed when the decision is hold and sends nothing', async () => {
    const decision = {
      delivery_id: pushDecisionId(PROFILE_ID, '2026-02-13', '09:00'),
      backend: 'manager-v1',
      policy_version: 'manager-generated-v1',
      send: false,
      assigned_probability: 0.18,
      chosen: { text: 'Hold today.' },
    };
    seedSnapshot(decision);

    const apnsClient = { sendAlert: vi.fn() };
    const nowUtc = new Date('2026-02-13T09:00:00.000Z');

    const out = await runProblemNudgeApnsSender(nowUtc, { apnsClient });
    expect(out.ok).toBe(true);
    expect(apnsClient.sendAlert).not.toHaveBeenCalled();
    expect(sentEvents()).toHaveLength(0);

    const suppressed = suppressedEvents();
    expect(suppressed).toHaveLength(1);
    expect(suppressed[0].properties).toEqual(
      expect.objectContaining({
        nudge_id: pushDecisionId(PROFILE_ID, '2026-02-13', '09:00'),
        variant: 0,
        local_hour: 9,
        reason: 'decision_hold',
        assigned_probability: 0.18,
      })
    );
  });

  it('does not capture notification_sent when the APNs send throws', async () => {
    const decision = {
      delivery_id: pushDecisionId(PROFILE_ID, '2026-02-13', '09:00'),
      backend: 'manager-v1',
      policy_version: 'manager-generated-v1',
      send: true,
      assigned_probability: 0.55,
      chosen: { text: 'Try once more.' },
    };
    seedSnapshot(decision);

    const apnsClient = {
      sendAlert: vi.fn().mockRejectedValue(new ApnsError({ status: 500, reason: 'InternalServerError' })),
    };
    const nowUtc = new Date('2026-02-13T09:00:00.000Z');

    const out = await runProblemNudgeApnsSender(nowUtc, { apnsClient });
    expect(out.ok).toBe(true);
    expect(sentEvents()).toHaveLength(0);
  });
});
