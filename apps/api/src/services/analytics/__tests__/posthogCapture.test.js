import { afterEach, describe, expect, it, vi } from 'vitest';
import { captureEvent } from '../posthogCapture.js';

describe('captureEvent', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('returns false without calling fetch when POSTHOG_API_KEY is missing', async () => {
    vi.stubEnv('POSTHOG_API_KEY', '');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const out = await captureEvent({
      event: 'notification_sent',
      distinctId: 'user-1',
      properties: { nudge_id: 'nudge-1' },
    });

    expect(out).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts a single capture payload when the key is set', async () => {
    vi.stubEnv('POSTHOG_API_KEY', 'phc_test_key');
    vi.stubEnv('POSTHOG_HOST', 'https://posthog.example.com');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);

    const out = await captureEvent({
      event: 'notification_sent',
      distinctId: 'user-1',
      properties: { nudge_id: 'nudge-1' },
    });

    expect(out).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://posthog.example.com/capture/');
    expect(init.method).toBe('POST');
    const body = JSON.parse(init.body);
    expect(body.api_key).toBe('phc_test_key');
    expect(body.event).toBe('notification_sent');
    expect(body.distinct_id).toBe('user-1');
    expect(body.properties.nudge_id).toBe('nudge-1');
    expect(typeof body.timestamp).toBe('string');
  });

  it('resolves false when fetch rejects', async () => {
    vi.stubEnv('POSTHOG_API_KEY', 'phc_test_key');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));

    const out = await captureEvent({
      event: 'notification_sent',
      distinctId: 'user-1',
      properties: { nudge_id: 'nudge-1' },
    });

    expect(out).toBe(false);
  });
});
