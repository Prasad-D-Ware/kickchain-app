import type { AppConfig } from "./app.types";

export const appConfig = {
  name: "Kickchain",
  shortName: "Kickchain",
  slug: "kickchain",
  bundleId: "com.kickchain.app",
  description: "On-chain World Cup prediction collectibles on Solana",

  theme: {
    brand: {
      primary: { light: "rgba(147, 51, 255, 1)", dark: "rgba(255, 255, 0, 1)" },
      onPrimary: { light: "#FFFFFF", dark: "#000000" },
      accent: { light: "rgba(176, 38, 255, 1)", dark: "rgba(204, 255, 0, 1)" },
      onAccent: { light: "#FFFFFF", dark: "#000000" },
      useAndroidDynamic: true,
    },
    system: {
      background: "native",
      secondaryBackground: "native",
      text: "native",
      secondaryText: "native",
      separator: "native",
      link: "native",
    },
  },

  features: {
    payments: false,
  },

  links: {
    privacyPolicy: "https://...",
    termsOfService: "https://...",
    support: "mailto:...",
  },
} as const satisfies AppConfig;
