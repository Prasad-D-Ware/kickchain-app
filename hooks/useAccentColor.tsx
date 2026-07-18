import { AccentColorContext } from "@/context/AccentColorContext";
import { getBrandColors, getSystemColor } from "@/theme/colors";
import { useColorScheme } from "@/hooks/useColorScheme";
import { UIColor } from "@/types/ui";
import { getColorValue } from "@/utils/colorUtils";
import React, { use, useState } from "react";

const COLOR_FAMILIES: UIColor[] = [
  "slate",
  "gray",
  "zinc",
  "neutral",
  "stone",
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "pink",
  "rose",
];

export function AccentColorProvider({
  children,
  initialHex = null,
}: {
  children: React.ReactNode;
  initialHex?: string | null;
}) {
  const colorScheme = useColorScheme();
  const dark = colorScheme === "dark";
  const [selectedHex, setSelectedHex] = useState<string | null>(initialHex);

  const brandAccent = getBrandColors(dark).accent;

  const accentHex = selectedHex ?? brandAccent;

  const backgroundColor = (() => {
    if (!selectedHex) {
      return getSystemColor("background") as string;
    }

    const isDark = dark;
    const targetShade = isDark ? 950 : 50;
    const sourceShade = isDark ? 400 : 500;

    for (const family of COLOR_FAMILIES) {
      if (selectedHex === getColorValue(family, sourceShade)) {
        return getColorValue(family, targetShade);
      }
    }

    return getSystemColor("background") as string;
  })();

  const getBackgroundColor = () => backgroundColor;

  const value = {
    accentHex,
    setAccentHex: setSelectedHex,
    getBackgroundColor,
    usesBrandAccent: selectedHex === null,
  };

  return (
    <AccentColorContext.Provider value={value}>
      {children}
    </AccentColorContext.Provider>
  );
}

export function useAccentColor() {
  const ctx = use(AccentColorContext);
  if (!ctx) {
    throw new Error(
      "useAccentColor must be used within an AccentColorProvider",
    );
  }
  return ctx;
}
