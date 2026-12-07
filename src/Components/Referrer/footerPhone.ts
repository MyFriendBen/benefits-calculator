// The digits to dial for a number as it's displayed, so "1-(888)-892-1162" dials 18888921162. Numbers
// come from config (footerPhone, or a partner information link), never from translated text.
function dialDigits(number: string): string {
  return number.replace(/[^0-9]/g, '');
}

// Builds the tel: link from the number the page displays, so the two can't disagree.
export function telHref(phone: string): string {
  return `tel:${dialDigits(phone)}`;
}

// The sms: link for a number shown as text ("898-211"), built the same way.
export function smsHref(phone: string): string {
  return `sms:${dialDigits(phone)}`;
}
