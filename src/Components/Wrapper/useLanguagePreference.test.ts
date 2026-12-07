import { act, renderHook } from '@testing-library/react';
import { Language } from '../../Assets/languageOptions';
import { getSelectedLanguage, useLanguagePreference } from './useLanguagePreference';

const LANGUAGES = ['en-us', 'es', 'vi'] as Language[];

// A page load: the starting language is the selected one, else English, as Wrapper's initializer gives it.
// pageDefault is undefined until the config loads, then the referrer's defaultLanguage.
const loadPage = (pageDefault: string) => {
  const hook = renderHook(
    ({ pageDefault }: { pageDefault: string | undefined }) =>
      useLanguagePreference(() => getSelectedLanguage() ?? ('en-us' as Language), LANGUAGES, pageDefault),
    { initialProps: { pageDefault: undefined as string | undefined } },
  );
  hook.rerender({ pageDefault });
  return hook;
};

describe('useLanguagePreference', () => {
  beforeEach(() => localStorage.clear());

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

  it('treats a language saved before this fix as selected', () => {
    localStorage.setItem('language', 'es');

    expect(loadPage('en-us').result.current.locale).toBe('es');
  });

  it('falls back to English for a language the page does not offer', () => {
    const { result } = loadPage('en-us');
    act(() => result.current.selectLanguage('xx'));

    expect(result.current.locale).toBe('en-us');
    expect(getSelectedLanguage()).toBe('en-us');
  });

  it('still works when the browser blocks storage', () => {
    const getItem = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    const { result } = loadPage('es');
    expect(result.current.locale).toBe('es');
    act(() => result.current.selectLanguage('vi'));
    expect(result.current.locale).toBe('vi');

    getItem.mockRestore();
    setItem.mockRestore();
    warn.mockRestore();
  });
});
