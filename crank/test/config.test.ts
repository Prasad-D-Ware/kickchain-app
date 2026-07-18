import { describe, it, expect } from "vitest";
import { loadConfig } from "../src/config";

describe("loadConfig", () => {
  it("parses env into a typed config with defaults", () => {
    const cfg = loadConfig({
      KICKCHAIN_PROGRAM_ID: "Kick1111111111111111111111111111111111111111",
    } as any);
    expect(cfg.rpcUrl).toBe("https://api.devnet.solana.com");
    expect(cfg.txlineJwtUrl).toBe("https://txline-dev.txodds.com/auth/guest/start");
    expect(cfg.serviceLevelId).toBe(1);
    expect(cfg.weeks).toBe(4);
    expect(cfg.kickchainProgramId).toBe("Kick1111111111111111111111111111111111111111");
  });

  it("throws when KICKCHAIN_PROGRAM_ID is missing", () => {
    expect(() => loadConfig({} as any)).toThrow(/KICKCHAIN_PROGRAM_ID/);
  });
});
