import { useEffect, useState } from 'react';
import { Language } from '../../Assets/languageOptions';

// The language a person picked themselves, saved in this browser. A partner page's default language is never
// saved here, so it doesn't follow the person to other pages.
const SELECTED_LANGUAGE_KEY = 'language';

export function getSelectedLanguage(): Language | null {
  try {
    return localStorage.getItem(SELECTED_LANGUAGE_KEY) as Language | null;
  } catch (e) {
    console.warn('localStorage unavailable (private browsing or quota exceeded):', e);
    return null;
  }
}

function saveSelectedLanguage(language: Language): void {
  try {
    localStorage.setItem(SELECTED_LANGUAGE_KEY, language);
  } catch (e) {
    // The app still works; the choice just isn't remembered.
    console.warn('Failed to save language preference to localStorage:', e);
  }
}

/*
 * The page's language. A language the person picks (step 1 or a header menu) is saved and wins from then on.
 * Until they pick one, a partner page's default language (referrer_data defaultLanguage, e.g. Spanish for
 * Hispanic Federation) applies on that page only. pageDefault is undefined until the config loads.
 */
export function useLanguagePreference(
  initialLocale: () => Language,
  languages: Language[],
  pageDefault: string | undefined,
): { locale: Language; selectLanguage: (newLocale: string) => void } {
  const [locale, setLocale] = useState<Language>(initialLocale);

  useEffect(() => {
    if (pageDefault === undefined || pageDefault === 'en-us') return;
    if (getSelectedLanguage() !== null) return;

    setLocale(pageDefault as Language);
  }, [pageDefault]);

  const selectLanguage = (newLocale: string) => {
    const selected = languages.includes(newLocale as Language) ? (newLocale as Language) : 'en-us';
    setLocale(selected);
    saveSelectedLanguage(selected);
  };

  return { locale, selectLanguage };
}
