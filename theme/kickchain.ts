/**
 * Brand design tokens for the premium dark UI.
 * Plain TS module — no React Native imports (keep it node-testable).
 */
export const kc = {
  bg: "#0a0b12",
  surface: "#12151f",
  surfaceAlt: "rgba(255,255,255,0.04)",
  border: "rgba(255,255,255,0.08)",
  text: "#eef1f8",
  textMuted: "#9aa3ba",
  gold: "#f2c14e",
  teal: "#39d6c6",
  space: { xs: 6, sm: 10, md: 16, lg: 22, xl: 32 },
  radius: { sm: 10, md: 16, lg: 22 },
  type: { display: "Oswald", body: undefined as string | undefined },
} as const;
