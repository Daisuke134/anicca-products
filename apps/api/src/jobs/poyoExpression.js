/**
 * Poyo face for APNs. Must stay in lock-step with iOS
 * PoyoExpression.select(...) (wiring spec §4). The Notification Service
 * Extension attaches the matching PNG when `aps['mutable-content'] === 1`
 * and `poyoExpression` is present.
 */
export function selectPoyoExpression(problemType, scheduledTime) {
  const type = String(problemType || '').toLowerCase();
  if (type.includes('comedy') || type.includes('celebrat') || type.includes('laugh')) return 'laughing';
  if (type.includes('achiev') || type.includes('streak') || type.includes('challenge')
      || type.includes('milestone') || type.includes('excited')) return 'excited';
  if (type.includes('sad') || type.includes('ruminat') || type.includes('self_loathing')
      || type.includes('self-loathing') || type.includes('anxiety') || type.includes('hard_day')
      || type.includes('grief') || type.includes('lonely')) return 'sad';
  if (type.includes('bedtime') || type.includes('sleep') || type.includes('rest')
      || type.includes('night') || type.includes('staying_up_late') || type.includes('cant_wake')) {
    return 'sleepy';
  }
  const hour = Number(String(scheduledTime || '').slice(0, 2));
  if (Number.isFinite(hour) && (hour >= 22 || hour < 5)) return 'sleepy';
  return 'happy';
}

export function withPoyoAttachment(payload, { problemType, scheduledTime } = {}) {
  const expression = selectPoyoExpression(
    problemType ?? payload.problemType,
    scheduledTime ?? payload.scheduledTime,
  );
  return {
    ...payload,
    aps: {
      ...(payload.aps || {}),
      'mutable-content': 1,
    },
    poyoExpression: expression,
  };
}
