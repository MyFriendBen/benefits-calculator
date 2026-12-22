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
  /**
   * The body's `code`, for endpoints that tell their refusals apart that way (two
   * different 429s, say). Null when the body wasn't read, wasn't JSON, or had none.
   */
  readonly code: string | null;

  constructor(status: number, statusText: string, retryAfterSeconds: number | null = null, code: string | null = null) {
    super(`${status} ${statusText}`);
    this.name = 'HttpError';
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
    this.code = code;
  }

  static fromResponse(response: Response): HttpError {
    return new HttpError(response.status, response.statusText, parseRetryAfter(response.headers.get('Retry-After')));
  }

  /** As `fromResponse`, and also reads `code` from a JSON body. An unreadable body leaves it null. */
  static async fromResponseWithCode(response: Response): Promise<HttpError> {
    let code: string | null = null;
    try {
      const body: unknown = await response.json();
      if (typeof body === 'object' && body !== null && !Array.isArray(body)) {
        const value = (body as Record<string, unknown>).code;
        code = typeof value === 'string' ? value : null;
      }
    } catch {
      // Not JSON (a proxy's HTML error page, an empty body): the status still says enough.
    }
    return new HttpError(
      response.status,
      response.statusText,
      parseRetryAfter(response.headers.get('Retry-After')),
      code,
    );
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
