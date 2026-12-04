const DECIMAL_DIGIT = /\p{Nd}/u;

// Unicode's decimal digits come in runs of ten consecutive code points, 0 to 9, so a digit's value is
// its distance from the start of its run, counted in tens.
function digitValue(digit: string): number {
  let codePoint = digit.codePointAt(0) as number;
  let offset = 0;
  while (DECIMAL_DIGIT.test(String.fromCodePoint(codePoint - 1))) {
    codePoint -= 1;
    offset += 1;
  }
  return offset % 10;
}

// The digits of a displayed number as 0-9, so a translation that writes it in another script's digits
// (Nepali "२-१-१") still dials 211.
function dialDigits(number: string): string {
  return Array.from(number)
    .filter((char) => DECIMAL_DIGIT.test(char))
    .map(digitValue)
    .join('');
}

// Builds the tel: link from the number the footer displays, so the two can't disagree.
export function telHref(phone: string): string {
  return `tel:${dialDigits(phone)}`;
}

// The sms: link for a number shown as text ("898-211"), built the same way.
export function smsHref(phone: string): string {
  return `sms:${dialDigits(phone)}`;
}
