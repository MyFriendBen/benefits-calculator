import { formatRetryAfter } from './formatRetryAfter';

describe('formatRetryAfter', () => {
  it('phrases a wait under an hour in minutes, rounded up', () => {
    expect(formatRetryAfter(2700, 'en-us')).toBe('in 45 minutes');
    expect(formatRetryAfter(2701, 'en-us')).toBe('in 46 minutes');
  });

  it('never says less than a minute', () => {
    expect(formatRetryAfter(0, 'en-us')).toBe('in 1 minute');
    expect(formatRetryAfter(5, 'en-us')).toBe('in 1 minute');
  });

  it('phrases an hour or more in hours, rounded up', () => {
    expect(formatRetryAfter(3600, 'en-us')).toBe('in 1 hour');
    expect(formatRetryAfter(3601, 'en-us')).toBe('in 2 hours');
    expect(formatRetryAfter(20 * 3600, 'en-us')).toBe('in 20 hours');
  });

  it('phrases it in the reading language', () => {
    expect(formatRetryAfter(7200, 'es')).toBe('dentro de 2 horas');
  });

  it('returns null for a language the browser cannot phrase, rather than English', () => {
    expect(formatRetryAfter(2700, 'ht')).toBeNull();
  });

  it('returns null for a wait that is not a number of seconds', () => {
    expect(formatRetryAfter(Number.NaN, 'en-us')).toBeNull();
    expect(formatRetryAfter(-1, 'en-us')).toBeNull();
  });

  it('returns null for an invalid language tag', () => {
    expect(formatRetryAfter(60, 'not a locale!')).toBeNull();
  });
});
