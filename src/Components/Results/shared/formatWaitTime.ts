/**
 * A wait of `seconds` as a duration, such as "45 minutes" or "2 horas", in
 * `locale`.
 *
 * The browser's `Intl.NumberFormat` does the wording and plurals, and the
 * popup shows it after a translated "Wait time" label. A placeholder inside a
 * translated sentence doesn't survive machine translation reliably (it was
 * dropped or misplaced in several languages), so the duration stays outside
 * the sentence. Returns null when the browser can't phrase it in that language
 * (Haitian Creole, today), so the caller leaves the wait out rather than mix in
 * English.
 *
 * Rounded up: under 90 minutes as minutes (at least one), so a wait just past an
 * hour doesn't read as two hours, then as hours.
 */
export function formatWaitTime(seconds: number, locale: string): string | null {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return null;
  }
  try {
    if (Intl.NumberFormat.supportedLocalesOf([locale]).length === 0) {
      return null;
    }
  } catch {
    // An invalid language tag.
    return null;
  }

  // The unit comes from the exact wait, so 89 minutes and 1 second stays in minutes.
  const [value, unit] =
    seconds < 90 * 60 ? [Math.max(1, Math.ceil(seconds / 60)), 'minute'] : [Math.ceil(seconds / 3600), 'hour'];
  return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' }).format(value);
}
