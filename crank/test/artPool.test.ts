import { describe, it, expect } from "vitest";
import { assignArt } from "../src/nft/artPool";

describe("assignArt", () => {
  it("is deterministic for the same seed", () => {
    const a = assignArt({ marketType: 0, rarity: "rare", subjectId: 0, seed: "PRED_A" });
    const b = assignArt({ marketType: 0, rarity: "rare", subjectId: 0, seed: "PRED_A" });
    expect(a).toEqual(b);
    expect(a.file).toContain("rare");
  });
  it("falls back to rarity pool when no override exists", () => {
    const a = assignArt({ marketType: 2, rarity: "legendary", subjectId: 0, seed: "X" });
    expect(a.file).toContain("legendary");
  });
});
