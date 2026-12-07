import { NativeModules, Platform } from 'react-native';
import { languageForStorefront } from './storefront';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import type { SupportedLanguage } from '../config/constants';

import { resources } from './resources';

const initialLanguage: SupportedLanguage = 'en';

export async function storefrontLanguage(): Promise<SupportedLanguage> {
  try {
    if (Platform.OS === 'ios') return languageForStorefront(await NativeModules.TIHStorefront.country());
    if (Platform.OS === 'android') {
      const { purchaseService } = await import('../services/purchases');
      const { default: Purchases } = await import('react-native-purchases');
      await purchaseService.configure();
      const storefront = await Purchases.getStorefront();
      return languageForStorefront(storefront?.countryCode);
    }
  } catch { /* Store services may be unavailable on a fresh offline installation. */ }
  return 'en';
}

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLanguage,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  compatibilityJSON: 'v4',
});

export { i18n, initialLanguage };

