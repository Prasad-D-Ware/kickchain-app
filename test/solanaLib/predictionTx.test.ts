import { describe, it, expect, vi } from "vitest";
import { PublicKey } from "@solana/web3.js";

vi.mock("../../solanaLib/connection", async (orig) => {
  const actual = await (orig as any)();
  return {
    ...actual,
    getConnection: () => ({
      getLatestBlockhash: async () => ({
        blockhash: "11111111111111111111111111111111",
        lastValidBlockHeight: 1,
      }),
    }),
  };
});

import { buildSubmitPredictionTx } from "../../solanaLib/predictionTx";

describe("buildSubmitPredictionTx (v2)", () => {
  it("builds an unsigned tx with the user as fee payer", async () => {
    const user = new PublicKey("BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ");
    // fixtureId, marketType=0 (result), subjectId=0, pick=0
    const tx = await buildSubmitPredictionTx(user, 900001, 0, 0, 0);
    expect(tx.feePayer?.equals(user)).toBe(true);
    expect(tx.instructions.length).toBe(1);
    expect(tx.signatures.length).toBe(0); // unsigned
    // instruction data = 8 disc + 8 fixture + 1 marketType + 8 subject + 1 pick = 26 bytes
    expect(tx.instructions[0].data.length).toBe(26);
  });
});
