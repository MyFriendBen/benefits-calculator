// Builds the tel: link from the number the footer displays, so the two can't disagree.
export function telHref(phone: string): string {
  return `tel:${phone.replace(/\D/g, '')}`;
}

// The sms: link for a number shown as text ("898-211"), built the same way.
export function smsHref(phone: string): string {
  return `sms:${phone.replace(/\D/g, '')}`;
}
