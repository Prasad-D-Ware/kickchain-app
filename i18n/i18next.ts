import { getLocales } from "expo-localization";
import i18next from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en";

export const resources = { en } as const;
export const defaultNS = "common";

const fallbackLanguage = "en";

function resolveLanguage(): string {
  const deviceLng = getLocales()[0]?.languageCode;
  if (deviceLng && deviceLng in resources) {
    return deviceLng;
  }
  return fallbackLanguage;
}

i18next.use(initReactI18next).init({
  resources,
  fallbackLng: fallbackLanguage,
  defaultNS,
  supportedLngs: Object.keys(resources),
  lng: resolveLanguage(),
  interpolation: {
    escapeValue: false,
  },
});

export default i18next;
