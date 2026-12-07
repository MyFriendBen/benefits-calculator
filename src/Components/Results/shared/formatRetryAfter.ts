/**
 * A wait of `seconds` as a phrase that fits "try again ___", such as "in 45
 * minutes" or "dentro de 2 horas", in `locale`.
 *
 * The browser's `Intl.RelativeTimeFormat` does the wording and plurals, so the
 * translated sentence only carries a simple `{when}` placeholder. Returns null
 * when the browser can't phrase it in that language (Haitian Creole, today),
 * so the caller can fall back to a sentence without a time rather than mix in
 * English.
 *
 * Rounded up: under an hour as minutes (at least one), then as hours.
 */
export function formatRetryAfter(seconds: number, locale: string): string | null {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return null;
  }
  let format: Intl.RelativeTimeFormat;
  try {
    if (Intl.RelativeTimeFormat.supportedLocalesOf([locale]).length === 0) {
      return null;
    }
    format = new Intl.RelativeTimeFormat(locale, { numeric: 'always' });
  } catch {
    // An invalid language tag.
    return null;
  }

  const minutes = Math.max(1, Math.ceil(seconds / 60));
  if (minutes < 60) {
    return format.format(minutes, 'minute');
  }
  return format.format(Math.ceil(minutes / 60), 'hour');
}
