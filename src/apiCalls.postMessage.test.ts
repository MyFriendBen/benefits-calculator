/**
 * What `postMessage` throws on a failed send (MFB-2551).
 *
 * The Save My Results tests mock `apiCalls` wholesale and reject with an `HttpError`
 * themselves, so they would stay green if `postMessage` went back to a plain
 * `Error`. These cover the real conversion from a fetch response.
 */
import { postMessage } from './apiCalls';
import { HttpError } from './Assets/httpError';

const MESSAGE = { screen: 'c0ffee00-0000-4000-8000-000000000001', phone: '+13035550100', type: 'textScreen' };

function respondWith(status: number, statusText: string, headers: Record<string, string> = {}) {
  global.fetch = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText,
    headers: { get: (name: string) => headers[name.toLowerCase()] ?? null },
    json: async () => ({}),
  }) as unknown as typeof fetch;
}

describe('postMessage failures', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('throws an HttpError with the wait from Retry-After on a 429', async () => {
    respondWith(429, 'Too Many Requests', { 'retry-after': '2700' });

    const error = await postMessage(MESSAGE).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).status).toBe(429);
    expect((error as HttpError).retryAfterSeconds).toBe(2700);
  });

  it('throws an HttpError carrying the status on a 422', async () => {
    respondWith(422, 'Unprocessable Entity');

    const error = await postMessage(MESSAGE).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).status).toBe(422);
    expect((error as HttpError).retryAfterSeconds).toBeNull();
  });

  it('resolves on success', async () => {
    respondWith(201, 'Created');

    await expect(postMessage(MESSAGE)).resolves.toEqual({});
  });
});
