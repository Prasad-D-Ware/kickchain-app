import { describe, it, expect } from "vitest";
import { PublicKey } from "@solana/web3.js";
import { KickchainReader } from "../../solanaLib/reader";

describe("KickchainReader PDAs (v2 markets)", () => {
  const reader = new KickchainReader();
  it("derives deterministic market + prediction PDAs", () => {
    const user = new PublicKey("BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ");
    const m1 = reader.marketPda(900001, 0, 0);
    expect(m1.equals(reader.marketPda(900001, 0, 0))).toBe(true);
    // different market type -> different market PDA
    expect(m1.equals(reader.marketPda(900001, 1, 0))).toBe(false);
    // different fixture -> different market PDA
    expect(m1.equals(reader.marketPda(900002, 0, 0))).toBe(false);
    expect(reader.predictionPda(user, m1).equals(reader.predictionPda(user, m1))).toBe(true);
  });
});
