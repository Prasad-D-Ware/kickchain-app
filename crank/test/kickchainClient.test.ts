import { describe, it, expect } from "vitest";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { KickchainClient } from "../src/chain/kickchainClient";

describe("KickchainClient.matchPda", () => {
  it("derives a deterministic match PDA from fixtureId", () => {
    const programId = new PublicKey("BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ");
    const client = new KickchainClient(new Connection("http://localhost:8899"), Keypair.generate(), programId);
    const a = client.matchPda(101);
    const b = client.matchPda(101);
    const c = client.matchPda(102);
    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(false);
  });
});
