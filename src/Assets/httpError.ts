/**
 * An HTTP error response, kept apart from `apiCalls.ts` so callers can tell
 * failures apart (a 429 from a 500) and tests that mock `apiCalls` can still
 * build one. The message keeps the `"<status> <statusText>"` form the plain
 * errors use.
 */
export class HttpError extends Error {
  readonly status: number;
  /** Seconds from a `Retry-After` header, or null when absent or not a number of seconds. */
  readonly retryAfterSeconds: number | null;

  constructor(status: number, statusText: string, retryAfterSeconds: number | null = null) {
    super(`${status} ${statusText}`);
    this.name = 'HttpError';
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }

  static fromResponse(response: Response): HttpError {
    return new HttpError(response.status, response.statusText, parseRetryAfter(response.headers.get('Retry-After')));
  }
}

/**
 * Seconds from a `Retry-After` header. The API sends whole seconds; the
 * HTTP-date form isn't used, so it reads as unknown.
 */
export function parseRetryAfter(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value.trim())) {
    return null;
  }
  return Number(value.trim());
}
