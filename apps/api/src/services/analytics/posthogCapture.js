const DEFAULT_POSTHOG_HOST = 'https://us.i.posthog.com';
const CAPTURE_TIMEOUT_MS = 3000;

export async function captureEvent({ event, distinctId, properties }) {
  const apiKey = process.env.POSTHOG_API_KEY;
  if (!apiKey) return false;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CAPTURE_TIMEOUT_MS);
  try {
    const host = process.env.POSTHOG_HOST || DEFAULT_POSTHOG_HOST;
    const res = await fetch(`${host}/capture/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: apiKey,
        event,
        distinct_id: distinctId,
        properties,
        timestamp: new Date().toISOString(),
      }),
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}
