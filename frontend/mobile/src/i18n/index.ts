import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';
import en from './en';
import fr from './fr';

export type AppLanguage = 'en' | 'fr';

export const supportedLanguages: { code: AppLanguage; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'fr', label: 'French', nativeLabel: 'Français' },
];

function detectInitialLanguage(): AppLanguage {
  const locales = Localization.getLocales();
  const primary = locales[0]?.languageCode?.toLowerCase();
  if (primary === 'fr') return 'fr';
  return 'en';
}

if (!i18n.isInitialized) {
  i18n
    .use(initReactI18next)
    .init({
      resources: {
        en: { translation: en },
        fr: { translation: fr },
      },
      lng: detectInitialLanguage(),
      fallbackLng: 'en',
      interpolation: { escapeValue: false },
      compatibilityJSON: 'v4',
      returnObjects: true,
    });
}

// init() only runs once (guarded above), so resources are read a single time.
// Re-apply the bundles on every module load (incl. Fast Refresh) so newly
// added keys appear without a full app restart.
i18n.addResourceBundle('en', 'translation', en, true, true);
i18n.addResourceBundle('fr', 'translation', fr, true, true);

export function setLanguage(lang: AppLanguage) {
  i18n.changeLanguage(lang);
}

export default i18n;
