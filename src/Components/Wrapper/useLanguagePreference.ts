import { useEffect, useRef, useState } from 'react';
import { Language } from '../../Assets/languageOptions';

// The language a person picked themselves (step 1 or a header menu), saved in this browser. A partner page's
// default language is never saved, so it doesn't follow the person to other pages.
const SELECTED_LANGUAGE_KEY = 'selectedLanguage';
// The screener used to save every language it showed here, page defaults included, so a value here doesn't
// mean the person picked it. It still sets the starting language, so nobody's language changes on deploy,
// but it doesn't count as a pick. Picking a language replaces it.
const LAST_LANGUAGE_KEY = 'language';

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    console.warn('localStorage unavailable (private browsing or quota exceeded):', e);
    return null;
  }
}

// The language the person picked, if they have.
export function getSelectedLanguage(): Language | null {
  return readStorage(SELECTED_LANGUAGE_KEY) as Language | null;
}

// The language to start with: the person's pick, else the language this browser last showed before picks
// were saved separately.
export function getStoredLanguage(): Language | null {
  return getSelectedLanguage() ?? (readStorage(LAST_LANGUAGE_KEY) as Language | null);
}

function saveSelectedLanguage(language: Language): void {
  try {
    localStorage.setItem(SELECTED_LANGUAGE_KEY, language);
    localStorage.removeItem(LAST_LANGUAGE_KEY);
  } catch (e) {
    // The app still works; the pick is kept for this visit only.
    console.warn('Failed to save language preference to localStorage:', e);
  }
}

/*
 * The page's language. A language the person picks wins from then on. Until they pick one, a partner page's
 * default language (referrer_data defaultLanguage, e.g. Spanish for Hispanic Federation) applies on that page
 * without being saved. pageDefault is undefined until the config loads.
 */
export function useLanguagePreference(
  initialLocale: () => Language,
  languages: Language[],
  pageDefault: string | undefined,
): { locale: Language; selectLanguage: (newLocale: string) => void } {
  const [locale, setLocale] = useState<Language>(initialLocale);
  // Also remembered here, so a pick still wins for this visit when the browser blocks storage.
  const pickedThisVisit = useRef(false);

  useEffect(() => {
    if (pageDefault === undefined || pageDefault === 'en-us') return;
    if (pickedThisVisit.current || getSelectedLanguage() !== null) return;

    setLocale(pageDefault as Language);
  }, [pageDefault]);

  const selectLanguage = (newLocale: string) => {
    if (!languages.includes(newLocale as Language)) {
      // Not a language this page offers, so not a pick to remember.
      setLocale('en-us');
      return;
    }

    pickedThisVisit.current = true;
    setLocale(newLocale as Language);
    saveSelectedLanguage(newLocale as Language);
  };

  return { locale, selectLanguage };
}
