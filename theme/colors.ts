import { appConfig } from "@/config/app";
import type { BrandColor } from "@/config/app.types";
import { useAccentColorContext } from "@/context/AccentColorContext";
import { DarkTheme, DefaultTheme, type Theme } from "expo-router/react-navigation";
import { Color } from "expo-router";
import { type ColorValue, Platform, useColorScheme } from "react-native";

// ---------------------------------------------------------------------------
// System colors — platform-native by default, hex override if configured
// ---------------------------------------------------------------------------

type SystemColorKey = keyof typeof appConfig.theme.system;
export type SystemColors = { [K in SystemColorKey]: string };

function getNativeDefault(key: SystemColorKey): ColorValue {
  const defaults: Record<SystemColorKey, ColorValue> = Platform.select({
    ios: {
      background: Color.ios.systemBackground,
      secondaryBackground: Color.ios.secondarySystemBackground,
      text: Color.ios.label,
      secondaryText: Color.ios.secondaryLabel,
      separator: Color.ios.separator,
      link: Color.ios.link,
    },
    android: {
      background: Color.android.dynamic.surfaceContainer,
      secondaryBackground: Color.android.dynamic.surfaceContainerHigh,
      text: Color.android.dynamic.onSurface,
      secondaryText: Color.android.dynamic.onSurfaceVariant,
      separator: Color.android.dynamic.outlineVariant,
      link: Color.android.dynamic.primary,
    },
    default: {
      background: "#FFFFFF",
      secondaryBackground: "#F2F2F7",
      text: "#000000",
      secondaryText: "#666666",
      separator: "#E0E0E0",
      link: "#007AFF",
    },
  })!;
  return defaults[key];
}

export function getSystemColor(key: SystemColorKey): ColorValue {
  const value = appConfig.theme.system[key];
  return value === "native" ? getNativeDefault(key) : value;
}

function resolveSystemColors(
  _colorScheme: string | null | undefined,
): SystemColors {
  return {
    background: getSystemColor("background") as string,
    secondaryBackground: getSystemColor("secondaryBackground") as string,
    text: getSystemColor("text") as string,
    secondaryText: getSystemColor("secondaryText") as string,
    separator: getSystemColor("separator") as string,
    link: getSystemColor("link") as string,
  };
}

export function useSystemColors(): SystemColors {
  const colorScheme = useColorScheme();
  return resolveSystemColors(colorScheme);
}

// ---------------------------------------------------------------------------
// Brand — hex or { light, dark }; on Android, Material You when enabled
// ---------------------------------------------------------------------------

export const isAndroidDynamic =
  Platform.OS === "android" &&
  (appConfig.theme.brand.useAndroidDynamic as boolean | undefined) !== false;

export type ResolvedBrand = {
  primary: string;
  onPrimary: string;
  accent: string;
  onAccent: string;
};

function resolveBrandColor(value: BrandColor, dark: boolean): string {
  return typeof value === "string" ? value : dark ? value.dark : value.light;
}

function getAndroidDynamicBrand(
  _colorScheme: string | null | undefined,
): ResolvedBrand {
  return {
    primary: Color.android.dynamic.primary as unknown as string,
    onPrimary: Color.android.dynamic.onPrimary as unknown as string,
    accent: Color.android.dynamic.secondary as unknown as string,
    onAccent: Color.android.dynamic.onSecondary as unknown as string,
  };
}

export function getBrandColors(dark: boolean): ResolvedBrand {
  if (isAndroidDynamic) {
    return getAndroidDynamicBrand(dark ? "dark" : "light");
  }
  const b = appConfig.theme.brand;
  return {
    primary: resolveBrandColor(b.primary, dark),
    onPrimary: resolveBrandColor(b.onPrimary, dark),
    accent: resolveBrandColor(b.accent, dark),
    onAccent: resolveBrandColor(b.onAccent, dark),
  };
}

export function useBrandColors(): ResolvedBrand {
  const colorScheme = useColorScheme();
  const accentContext = useAccentColorContext();
  const colors = getBrandColors(colorScheme === "dark");

  if (!accentContext) {
    return colors;
  }

  return {
    ...colors,
    accent: accentContext.accentHex,
  };
}

export const brand = getBrandColors(false);

// ---------------------------------------------------------------------------
// Navigation theme
// ---------------------------------------------------------------------------

export function getNavigationTheme(
  dark: boolean,
  primaryOverride?: string,
): Theme {
  const base = dark ? DarkTheme : DefaultTheme;
  const brandColors = getBrandColors(dark);
  const primary = primaryOverride ?? brandColors.accent;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary,
      background: getSystemColor("background") as string,
      card: getSystemColor("secondaryBackground") as string,
      text: getSystemColor("text") as string,
      border: getSystemColor("separator") as string,
      notification: primary,
    },
  };
}
