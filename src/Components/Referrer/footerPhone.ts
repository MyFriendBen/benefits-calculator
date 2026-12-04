// Where 0 sits in each digit set our translations use besides 0-9. Machine translation writes numbers in
// a language's own digits: in December 2026, production translations did so in most Nepali and Burmese
// text with digits (including "२-१-१" in partner footers) and in a few Arabic ones (including crisis
// line numbers). A call or text link needs 0-9, so these map back. A language with digits not listed
// here dials nothing until its zero is added; the API's partner page check lists the same sets.
const OTHER_ZEROS = [
  '٠', // Arabic-Indic (Arabic, Urdu)
  '०', // Devanagari (Nepali)
  '၀', // Myanmar (Burmese)
].map((zero) => zero.codePointAt(0) as number);

// The digits of a displayed number as 0-9, so "२-१-१" dials 211.
function dialDigits(number: string): string {
  return Array.from(number, (char) => {
    if (char >= '0' && char <= '9') return char;
    const codePoint = char.codePointAt(0) as number;
    const zero = OTHER_ZEROS.find((start) => codePoint >= start && codePoint <= start + 9);
    return zero === undefined ? '' : String(codePoint - zero);
  }).join('');
}

// Builds the tel: link from the number the footer displays, so the two can't disagree.
export function telHref(phone: string): string {
  return `tel:${dialDigits(phone)}`;
}

// The sms: link for a number shown as text ("898-211"), built the same way.
export function smsHref(phone: string): string {
  return `sms:${dialDigits(phone)}`;
}
