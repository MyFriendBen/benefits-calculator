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

describe('HttpError.fromResponseWithCode', () => {
  const withBody = (status: number, json: () => Promise<unknown>, retryAfter: string | null = null) =>
    ({
      status,
      statusText: 'Too Many Requests',
      headers: { get: (name: string) => (name.toLowerCase() === 'retry-after' ? retryAfter : null) },
      json,
    } as unknown as Response);

  it("reads the body's code alongside the status and wait", async () => {
    const error = await HttpError.fromResponseWithCode(withBody(429, async () => ({ code: 'onramp_throttled' }), '60'));

    expect(error).toBeInstanceOf(HttpError);
    expect(error.status).toBe(429);
    expect(error.retryAfterSeconds).toBe(60);
    expect(error.code).toBe('onramp_throttled');
  });

  it.each([
    ['a body that is not JSON', async () => Promise.reject(new SyntaxError('Unexpected token <'))],
    ['a list body', async () => ['Expected a JSON object.']],
    ['a body without a code', async () => ({ detail: 'Not found.' })],
    ['a code that is not a string', async () => ({ code: 7 })],
    ['a null body', async () => null],
  ])('has no code for %s', async (_, json) => {
    const error = await HttpError.fromResponseWithCode(withBody(400, json));

    expect(error.status).toBe(400);
    expect(error.code).toBeNull();
  });

  it('has no code from the plain constructor', () => {
    expect(HttpError.fromResponse(response(500, 'Internal Server Error', null)).code).toBeNull();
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
