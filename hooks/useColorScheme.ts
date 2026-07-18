import { useColorScheme as useRNColorScheme } from "react-native";

/** Resolves the active light/dark scheme; defaults to light when unknown. */
export function useColorScheme() {
  return useRNColorScheme() ?? "light";
}
