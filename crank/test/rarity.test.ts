import { describe, it, expect } from "vitest";
import { rarityFromOdds, RARITY, rarityWeight } from "../src/nft/rarity";

describe("rarity", () => {
  it("bands odds correctly", () => {
    expect(rarityFromOdds(1999)).toBe("common");
    expect(rarityFromOdds(2000)).toBe("rare");
    expect(rarityFromOdds(3499)).toBe("rare");
    expect(rarityFromOdds(3500)).toBe("epic");
    expect(rarityFromOdds(6999)).toBe("epic");
    expect(rarityFromOdds(7000)).toBe("legendary");
  });
  it("RARITY index maps to on-chain u8 and weights ascend", () => {
    expect(RARITY).toEqual(["common", "rare", "epic", "legendary"]);
    expect(rarityWeight("common")).toBe(1);
    expect(rarityWeight("legendary")).toBe(5);
  });
});
