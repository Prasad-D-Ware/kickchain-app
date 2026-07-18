type HexColor = `#${string}`;
type RgbaColor = `rgba(${string})`;
type ThemeColor = HexColor | RgbaColor;
export type BrandColor = ThemeColor | { light: ThemeColor; dark: ThemeColor };

export type AppConfig = {
  name: string;
  shortName: string;
  slug: string;
  bundleId: string;
  description: string;

  theme: {
    brand: {
      primary: BrandColor;
      onPrimary: BrandColor;
      accent: BrandColor;
      onAccent: BrandColor;
      /** Material You dynamic brand tokens on Android (default: true when omitted) */
      useAndroidDynamic?: boolean;
    };
    system: Record<
      | "background"
      | "secondaryBackground"
      | "text"
      | "secondaryText"
      | "separator"
      | "link",
      "native" | HexColor
    >;
  };

  features: {
    payments: boolean;
  };

  links: {
    privacyPolicy: string;
    termsOfService: string;
    support: string;
  };
};
