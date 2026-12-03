import { hasLogo } from './referrerDataInfo';

describe('hasLogo', () => {
  it('knows registered images and the language-aware CESN logo', () => {
    expect(hasLogo('HispanicFederation_MFBLogo')).toBe(true);
    expect(hasLogo('CESN_Logo')).toBe(true);
  });

  it('rejects names the screener cannot render', () => {
    expect(hasLogo('Not_Registered_Yet')).toBe(false);
    expect(hasLogo('toString')).toBe(false);
  });
});
