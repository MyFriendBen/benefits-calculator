import { formatWaitTime } from './formatWaitTime';

describe('formatWaitTime', () => {
  it('phrases a wait under an hour in minutes, rounded up', () => {
    expect(formatWaitTime(2700, 'en-us')).toBe('45 minutes');
    expect(formatWaitTime(2701, 'en-us')).toBe('46 minutes');
  });

  it('never says less than a minute', () => {
    expect(formatWaitTime(0, 'en-us')).toBe('1 minute');
    expect(formatWaitTime(5, 'en-us')).toBe('1 minute');
  });

  it('keeps a wait just past an hour in minutes', () => {
    expect(formatWaitTime(3600, 'en-us')).toBe('60 minutes');
    expect(formatWaitTime(3601, 'en-us')).toBe('61 minutes');
    expect(formatWaitTime(89 * 60, 'en-us')).toBe('89 minutes');
    expect(formatWaitTime(89 * 60 + 1, 'en-us')).toBe('90 minutes');
  });

  it('phrases 90 minutes or more in hours, rounded up', () => {
    expect(formatWaitTime(90 * 60, 'en-us')).toBe('2 hours');
    expect(formatWaitTime(3 * 3600, 'en-us')).toBe('3 hours');
    expect(formatWaitTime(20 * 3600, 'en-us')).toBe('20 hours');
  });

  it('phrases it in the reading language', () => {
    expect(formatWaitTime(7200, 'es')).toBe('2 horas');
  });

  it('returns null for a language the browser cannot phrase, rather than English', () => {
    expect(formatWaitTime(2700, 'ht')).toBeNull();
  });

  it('returns null for a wait that is not a number of seconds', () => {
    expect(formatWaitTime(Number.NaN, 'en-us')).toBeNull();
    expect(formatWaitTime(-1, 'en-us')).toBeNull();
  });

  it('returns null for an invalid language tag', () => {
    expect(formatWaitTime(60, 'not a locale!')).toBeNull();
  });
});
