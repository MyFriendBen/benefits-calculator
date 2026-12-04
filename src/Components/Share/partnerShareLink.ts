/*
 * A partner page shares the partner's own link (its referrer_data shareLink, e.g. ".../nc?referrer=ccla"),
 * so someone it is shared with lands on the partner's page and their screen counts for the partner, as it
 * did with the share button the partner headers used to have. Only an absolute https link that names a
 * referrer counts: the white labels' plain default links (no referrer) and anything else keep the share
 * modal's own friend-referral links. The energy calculator always keeps those.
 */
export function partnerShareLink(shareLink: unknown, isEnergyCalculator: boolean): string | undefined {
  if (isEnergyCalculator || typeof shareLink !== 'string') return undefined;

  let url: URL;
  try {
    url = new URL(shareLink.trim());
  } catch {
    return undefined;
  }

  if (url.protocol !== 'https:' || !url.searchParams.get('referrer')) return undefined;
  return url.href;
}
