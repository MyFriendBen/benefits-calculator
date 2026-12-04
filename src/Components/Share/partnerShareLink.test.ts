import { partnerShareLink } from './partnerShareLink';

describe('partnerShareLink', () => {
  it('returns a partner link that names a referrer', () => {
    expect(partnerShareLink('https://screener.myfriendben.org/nc/step-1?referrer=ccla', false)).toBe(
      'https://screener.myfriendben.org/nc/step-1?referrer=ccla',
    );
    expect(partnerShareLink('https://screener.myfriendben.org/nc?referrer=lanc', false)).toBe(
      'https://screener.myfriendben.org/nc?referrer=lanc',
    );
  });

  it('normalizes a link with no path, as the 2-1-1 Colorado one is written', () => {
    expect(partnerShareLink('https://screener.myfriendben.org?referrer=211co', false)).toBe(
      'https://screener.myfriendben.org/?referrer=211co',
    );
  });

  it('ignores surrounding whitespace', () => {
    expect(partnerShareLink('  https://screener.myfriendben.org/nc?referrer=ccla \n', false)).toBe(
      'https://screener.myfriendben.org/nc?referrer=ccla',
    );
  });

  it('leaves the plain default links to the friend-referral links', () => {
    expect(partnerShareLink('https://screener.myfriendben.org', false)).toBeUndefined();
    expect(partnerShareLink('https://screener.myfriendben.org/nc', false)).toBeUndefined();
    expect(partnerShareLink('https://screener.myfriendben.org/nc?referrer=', false)).toBeUndefined();
    expect(partnerShareLink('https://screener.myfriendben.org/nc?utm_source=ccla', false)).toBeUndefined();
  });

  it('rejects links that are empty, relative, not https or not a string', () => {
    expect(partnerShareLink('', false)).toBeUndefined();
    expect(partnerShareLink('/cesn', false)).toBeUndefined();
    expect(partnerShareLink('/nc?referrer=ccla', false)).toBeUndefined();
    expect(partnerShareLink('http://screener.myfriendben.org/nc?referrer=ccla', false)).toBeUndefined();
    expect(partnerShareLink('javascript:alert(1)//?referrer=ccla', false)).toBeUndefined();
    expect(partnerShareLink(undefined, false)).toBeUndefined();
    expect(partnerShareLink(null, false)).toBeUndefined();
  });

  it('never applies on the energy calculator', () => {
    expect(partnerShareLink('https://screener.myfriendben.org/cesn?referrer=cudenver', true)).toBeUndefined();
  });
});
