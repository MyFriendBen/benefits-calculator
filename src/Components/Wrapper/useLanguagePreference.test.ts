import { act, renderHook, RenderHookResult } from '@testing-library/react';
import { Language } from '../../Assets/languageOptions';
import { getSelectedLanguage, useLanguagePreference } from './useLanguagePreference';

const LANGUAGES = ['en-us', 'es', 'vi'] as Language[];

type PageProps = { languages: Language[]; pageDefault: string | undefined };

// A page load: the config hasn't loaded (no languages, no pageDefault), then it loads.
const loadPage = (
  pageDefault: string,
  languages: Language[] = LANGUAGES,
): RenderHookResult<ReturnType<typeof useLanguagePreference>, PageProps> => {
  const hook = renderHook(({ languages, pageDefault }: PageProps) => useLanguagePreference(languages, pageDefault), {
    initialProps: { languages: [], pageDefault: undefined } as PageProps,
  });
  hook.rerender({ languages, pageDefault });
  return hook;
};

describe('useLanguagePreference', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => jest.restoreAllMocks());

  it('opens a partner page in its default language without saving it', () => {
    const { result } = loadPage('es');

    expect(result.current.locale).toBe('es');
    expect(getSelectedLanguage()).toBeNull();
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
    it('keeps a language other than English as the pick, even on a partner page', () => {
      localStorage.setItem('language', 'vi');

      expect(loadPage('en-us').result.current.locale).toBe('vi');
      expect(loadPage('es').result.current.locale).toBe('vi');
    });

    it('keeps Spanish', () => {
      localStorage.setItem('language', 'es');

      expect(loadPage('en-us').result.current.locale).toBe('es');
    });

    it("doesn't take English as a pick, so a partner page still opens in its language", () => {
      localStorage.setItem('language', 'en-us');

      expect(loadPage('es').result.current.locale).toBe('es');
    });

    it('gives way to a new pick', () => {
      localStorage.setItem('language', 'es');
      const { result } = loadPage('en-us');
      act(() => result.current.selectLanguage('en-us'));

      expect(result.current.locale).toBe('en-us');
      expect(loadPage('es').result.current.locale).toBe('en-us');
    });
  });

  it("keeps the current language when asked for one the page doesn't offer", () => {
    const { result } = loadPage('es');
    act(() => result.current.selectLanguage('xx'));

    expect(result.current.locale).toBe('es');
    expect(getSelectedLanguage()).toBeNull();
  });

  describe("with a code the page doesn't offer", () => {
    it('falls back to English for a saved pick, keeping it for pages that offer it', () => {
      localStorage.setItem('selectedLanguage', 'ur');

      expect(loadPage('en-us').result.current.locale).toBe('en-us');
      expect(getSelectedLanguage()).toBe('ur');
    });

    it("falls back to the partner's default language for a saved pick", () => {
      localStorage.setItem('selectedLanguage', 'ur');

      expect(loadPage('es').result.current.locale).toBe('es');
    });

    it('falls back to English for a partner default the page does not offer', () => {
      expect(loadPage('ur').result.current.locale).toBe('en-us');
    });

    it('uses the saved pick on a page that offers it', () => {
      localStorage.setItem('selectedLanguage', 'ur');

      expect(loadPage('en-us', [...LANGUAGES, 'ur' as Language]).result.current.locale).toBe('ur');
    });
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
    rerender({ languages: LANGUAGES, pageDefault: 'es' });
    expect(result.current.locale).toBe('vi');
  });
});
