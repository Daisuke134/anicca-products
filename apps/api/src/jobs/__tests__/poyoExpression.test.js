import { describe, expect, it } from 'vitest';
import { selectPoyoExpression, withPoyoAttachment } from '../poyoExpression.js';

describe('selectPoyoExpression', () => {
  it('maps rumination to sad', () => {
    expect(selectPoyoExpression('rumination', '14:00')).toBe('sad');
  });
  it('maps night hours to sleepy when type is generic', () => {
    expect(selectPoyoExpression('affirmation', '23:45')).toBe('sleepy');
  });
  it('maps morning affirmation to happy', () => {
    expect(selectPoyoExpression('affirmation', '09:00')).toBe('happy');
  });
  it('maps staying_up_late to sleepy', () => {
    expect(selectPoyoExpression('staying_up_late', '14:00')).toBe('sleepy');
  });
});

describe('withPoyoAttachment', () => {
  it('adds mutable-content and poyoExpression', () => {
    const out = withPoyoAttachment({
      aps: { alert: { title: 'Anicca', body: 'hi' }, category: 'AFFIRMATION', sound: 'default' },
      scheduledTime: '09:00',
      problemType: 'affirmation',
    });
    expect(out.aps['mutable-content']).toBe(1);
    expect(out.poyoExpression).toBe('happy');
    expect(out.aps.category).toBe('AFFIRMATION');
  });
});
