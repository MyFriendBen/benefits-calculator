import { HttpError, parseRetryAfter } from './httpError';

const response = (status: number, statusText: string, retryAfter: string | null) =>
  ({
    status,
    statusText,
    headers: { get: (name: string) => (name.toLowerCase() === 'retry-after' ? retryAfter : null) },
  } as unknown as Response);

describe('HttpError.fromResponse', () => {
  it('keeps the status and the seconds from Retry-After', () => {
    const error = HttpError.fromResponse(response(429, 'Too Many Requests', '2700'));

    expect(error).toBeInstanceOf(HttpError);
    expect(error).toBeInstanceOf(Error);
    expect(error.status).toBe(429);
    expect(error.retryAfterSeconds).toBe(2700);
    expect(error.message).toBe('429 Too Many Requests');
  });

  it('has no wait when the header is absent', () => {
    expect(HttpError.fromResponse(response(500, 'Internal Server Error', null)).retryAfterSeconds).toBeNull();
  });
});

describe('parseRetryAfter', () => {
  it('reads whole seconds', () => {
    expect(parseRetryAfter('0')).toBe(0);
    expect(parseRetryAfter(' 120 ')).toBe(120);
  });

  it('treats anything else as unknown', () => {
    expect(parseRetryAfter(null)).toBeNull();
    expect(parseRetryAfter('')).toBeNull();
    expect(parseRetryAfter('-5')).toBeNull();
    expect(parseRetryAfter('1.5')).toBeNull();
    expect(parseRetryAfter('Wed, 21 Oct 2026 07:28:00 GMT')).toBeNull();
  });
});
