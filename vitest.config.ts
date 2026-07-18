import { defineConfig } from "vitest/config";

// Node-side unit tests for the Solana logic layer (solanaLib/*).
// UI + wallet (React Native) is verified on-device, not here.
export default defineConfig({
  test: { include: ["test/**/*.test.ts"] },
});
