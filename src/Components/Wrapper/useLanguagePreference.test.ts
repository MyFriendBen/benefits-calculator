import { act, renderHook } from '@testing-library/react';
import { Language } from '../../Assets/languageOptions';
import { getSelectedLanguage, getStoredLanguage, useLanguagePreference } from './useLanguagePreference';

const LANGUAGES = ['en-us', 'es', 'vi'] as Language[];

// A page load: the starting language is the stored one, else English, as Wrapper's initializer gives it.
// pageDefault is undefined until the config loads, then the referrer's defaultLanguage.
const loadPage = (pageDefault: string) => {
  const hook = renderHook(
    ({ pageDefault }: { pageDefault: string | undefined }) =>
      useLanguagePreference(() => getStoredLanguage() ?? ('en-us' as Language), LANGUAGES, pageDefault),
    { initialProps: { pageDefault: undefined as string | undefined } },
  );
  hook.rerender({ pageDefault });
  return hook;
};

describe('useLanguagePreference', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => jest.restoreAllMocks());

  it('opens a partner page in its default language without saving it', () => {
    const { result } = loadPage('es');

    expect(result.current.locale).toBe('es');
    expect(getStoredLanguage()).toBeNull();
  });

  it('opens the next page in English after a Spanish partner page', () => {
    loadPage('es').unmount();

    expect(loadPage('en-us').result.current.locale).toBe('en-us');
  });

  it('keeps a language the person picks, on the partner page and on later visits', () => {
    const hfed = loadPage('es');
    act(() => hfed.result.current.selectLanguage('en-us'));

    expect(hfed.result.current.locale).toBe('en-us');
    expect(getSelectedLanguage()).toBe('en-us');

    hfed.unmount();
    expect(loadPage('es').result.current.locale).toBe('en-us');
  });

  it('keeps a language picked on another page when the person opens a partner page', () => {
    const standard = loadPage('en-us');
    act(() => standard.result.current.selectLanguage('vi'));
    standard.unmount();

    expect(loadPage('es').result.current.locale).toBe('vi');
  });

  describe('with a language the screener saved before picks were kept separately', () => {
    it('still starts there, so a browser stuck on Spanish stays Spanish until someone picks', () => {
      localStorage.setItem('language', 'es');

      expect(loadPage('en-us').result.current.locale).toBe('es');
    });

    it("doesn't count it as a pick, so a returning visitor still gets the partner's language", () => {
      localStorage.setItem('language', 'en-us');

      expect(loadPage('es').result.current.locale).toBe('es');
    });

    it('replaces it when the person picks a language', () => {
      localStorage.setItem('language', 'es');
      const { result } = loadPage('en-us');
      act(() => result.current.selectLanguage('en-us'));

      expect(localStorage.getItem('language')).toBeNull();
      expect(getStoredLanguage()).toBe('en-us');
    });
  });

  it("falls back to English for a language the page doesn't offer, without saving it", () => {
    const { result } = loadPage('en-us');
    act(() => result.current.selectLanguage('xx'));

    expect(result.current.locale).toBe('en-us');
    expect(getStoredLanguage()).toBeNull();
  });

  it('keeps a pick for the visit when the browser blocks storage', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    jest.spyOn(console, 'warn').mockImplementation(() => {});

    const { result, rerender } = loadPage('en-us');
    act(() => result.current.selectLanguage('vi'));
    expect(result.current.locale).toBe('vi');

    // The config changes to a partner page with a default language later in the same visit.
    rerender({ pageDefault: 'es' });
    expect(result.current.locale).toBe('vi');
  });
});
