import { act, renderHook, RenderHookResult } from '@testing-library/react';
import { Language } from '../../Assets/languageOptions';
import { getSelectedLanguage, useLanguagePreference } from './useLanguagePreference';

const LANGUAGES = ['en-us', 'es', 'vi'] as Language[];

type PageProps = { pageDefault: string | undefined };

// A page load: pageDefault is undefined until the config loads, then the referrer's defaultLanguage.
const loadPage = (pageDefault: string): RenderHookResult<ReturnType<typeof useLanguagePreference>, PageProps> => {
  const hook = renderHook(({ pageDefault }: PageProps) => useLanguagePreference(LANGUAGES, pageDefault), {
    initialProps: { pageDefault: undefined } as PageProps,
  });
  hook.rerender({ pageDefault });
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

  it('ignores the language the screener used to save on every page load', () => {
    localStorage.setItem('language', 'es');

    expect(loadPage('en-us').result.current.locale).toBe('en-us');
  });

  it("keeps the current language when asked for one the page doesn't offer", () => {
    const { result } = loadPage('es');
    act(() => result.current.selectLanguage('xx'));

    expect(result.current.locale).toBe('es');
    expect(getSelectedLanguage()).toBeNull();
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
