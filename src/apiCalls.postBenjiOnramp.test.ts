/**
 * What `postBenjiOnramp` sends and throws (MFB-3060). The form tests mock `apiCalls`
 * wholesale, so these cover the real request body and the conversion of a refusal.
 */
import { postBenjiOnramp } from './apiCalls';
import { HttpError } from './Assets/httpError';

const REQUEST = {
  screen: 'c0ffee00-0000-4000-8000-000000000001',
  phone: '+13035550100',
  language: 'es',
  visible_programs: [{ name_abbreviated: 'co_snap', value: 6636 }],
};

function respondWith(status: number, body: unknown, headers: Record<string, string> = {}) {
  const fetchMock = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText: 'Status',
    headers: { get: (name: string) => headers[name.toLowerCase()] ?? null },
    json: async () => body,
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  return fetchMock;
}

describe('postBenjiOnramp', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('posts the request with consent set, to the on-ramp', async () => {
    const fetchMock = respondWith(201, { outcome: 'invited', invited: true });

    await expect(postBenjiOnramp(REQUEST)).resolves.toEqual({ outcome: 'invited', invited: true });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/assistant\/sms\/onramp\/$/);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toStrictEqual({ ...REQUEST, consent: true });
  });

  it("throws an HttpError carrying the body's code and the wait", async () => {
    respondWith(429, { code: 'onramp_throttled' }, { 'retry-after': '120' });

    const error = await postBenjiOnramp(REQUEST).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).status).toBe(429);
    expect((error as HttpError).code).toBe('onramp_throttled');
    expect((error as HttpError).retryAfterSeconds).toBe(120);
  });

  it('tells the daily cap apart from a throttle', async () => {
    respondWith(429, { code: 'onramp_daily_cap' });

    const error = (await postBenjiOnramp(REQUEST).catch((e: unknown) => e)) as HttpError;

    expect(error.code).toBe('onramp_daily_cap');
  });
});
