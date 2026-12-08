import { hasLogo } from './referrerDataInfo';

describe('hasLogo', () => {
  it('knows registered images and the language-aware CESN logo', () => {
    expect(hasLogo('HispanicFederation_MFBLogo')).toBe(true);
    expect(hasLogo('CESN_Logo')).toBe(true);
  });

  it('knows the CCLA and LANC header logos', () => {
    expect(hasLogo('CCLA_MFBLogo')).toBe(true);
    expect(hasLogo('LANC_MFBLogo')).toBe(true);
  });

  it('knows the 2-1-1 Colorado and NC 211 header logos', () => {
    expect(hasLogo('CO211_MFBLogo')).toBe(true);
    expect(hasLogo('NC211_MFBLogo')).toBe(true);
  });

  it('rejects names the screener cannot render', () => {
    expect(hasLogo('Not_Registered_Yet')).toBe(false);
    expect(hasLogo('toString')).toBe(false);
  });
});
