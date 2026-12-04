import { smsHref, telHref } from './footerPhone';

describe('telHref', () => {
  it('keeps only the digits of a display-formatted number', () => {
    expect(telHref('1-(888)-892-1162')).toBe('tel:18888921162');
    expect(telHref('(866) 760-6489')).toBe('tel:8667606489');
    expect(telHref('1-844-438-6827')).toBe('tel:18444386827');
  });

  it("dials a number written in another script's digits", () => {
    expect(telHref('२-१-१')).toBe('tel:211'); // Nepali
    expect(telHref('٢-١-١')).toBe('tel:211'); // Arabic
    expect(telHref('၂-၁-၁')).toBe('tel:211'); // Burmese
    expect(telHref('(८६६) ७६०-६४८९')).toBe('tel:8667606489');
  });

  it('drops digits from a set it does not list', () => {
    expect(telHref('২-১-১')).toBe('tel:'); // Bengali
  });
});

describe('smsHref', () => {
  it('texts the digits of the number shown, in any script', () => {
    expect(smsHref('898-211*')).toBe('sms:898211');
    expect(smsHref('८९८-२११*')).toBe('sms:898211');
  });
});
