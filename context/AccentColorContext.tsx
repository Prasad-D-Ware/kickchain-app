import { createContext, use } from "react";

export type AccentColorContextValue = {
  accentHex: string;
  setAccentHex: (hex: string | null) => void;
  getBackgroundColor: () => string;
  usesBrandAccent: boolean;
};

export const AccentColorContext = createContext<
  AccentColorContextValue | undefined
>(undefined);

export function useAccentColorContext(): AccentColorContextValue | undefined {
  return use(AccentColorContext);
}
