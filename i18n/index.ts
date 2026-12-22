// Hermes has no Intl.PluralRules, which i18next needs for "2 dni" and "5 dni".
import 'intl-pluralrules';
import { getLocales } from 'expo-localization';
import i18next, { changeLanguage } from 'i18next';
import { useEffect } from 'react';
import { initReactI18next } from 'react-i18next';
import { useMe } from '@/data/account';
import en from './en';
import pl from './pl';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: typeof pl;
  }
}

const deviceLanguage = () => (getLocales()[0]?.languageCode === 'pl' ? 'pl' : 'en');

// eslint-disable-next-line import/no-named-as-default-member
void i18next.use(initReactI18next).init({
  lng: deviceLanguage(),
  fallbackLng: 'en',
  supportedLngs: ['pl', 'en'],
  defaultNS: 'common',
  resources: { pl, en },
  initAsync: false,
  interpolation: { escapeValue: false },
});

/** The language chosen by the person or, before signing in, the one of the phone. */
export function useLanguage() {
  const { data: me } = useMe();
  const language = me?.language;
  useEffect(() => {
    void changeLanguage(language ?? deviceLanguage());
  }, [language]);
}
