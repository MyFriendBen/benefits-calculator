import { useState } from 'react';
import { Language } from '../../Assets/languageOptions';

// The language the person picked (step 1 or a header menu), saved in this browser. Only picks are saved, so a
// partner page's default language doesn't follow the person to other pages.
const SELECTED_LANGUAGE_KEY = 'selectedLanguage';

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
    // The pick still holds for this visit, in state.
    console.warn('Failed to save language preference to localStorage:', e);
  }
}

/*
 * The page's language: the person's pick, else the page's default language (referrer_data defaultLanguage,
 * e.g. Spanish for Hispanic Federation), else English. A code the page doesn't offer is skipped, e.g. a pick
 * made on another white label or a language since removed. languages is empty and pageDefault undefined until
 * the config loads; until then the pick is used as-is.
 */
export function useLanguagePreference(
  languages: Language[],
  pageDefault: string | undefined,
): { locale: Language; selectLanguage: (newLocale: string) => void } {
  const [picked, setPicked] = useState<Language | null>(getSelectedLanguage);
  const configLoaded = languages.length > 0;
  const offered = (code: string | null | undefined): code is Language =>
    !!code && (!configLoaded || languages.includes(code as Language));
  const locale: Language = offered(picked) ? picked : offered(pageDefault) ? pageDefault : 'en-us';

  const selectLanguage = (newLocale: string): void => {
    // Not a language this page offers: keep the current one.
    if (!languages.includes(newLocale as Language)) return;

    setPicked(newLocale as Language);
    saveSelectedLanguage(newLocale as Language);
  };

  return { locale, selectLanguage };
}
