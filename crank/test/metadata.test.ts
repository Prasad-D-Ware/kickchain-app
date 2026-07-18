import { describe, it, expect } from "vitest";
import { buildMetadata } from "../src/nft/metadata";

describe("buildMetadata", () => {
  it("formats odds as a decimal string from oddsX1000", () => {
    const m = buildMetadata({
      team: "France",
      matchName: "France v Spain",
      marketLabel: "RESULT",
      betLabel: "France",
      oddsX1000: 2421,
      rarity: "epic",
      edition: 7,
      result: "pending",
      imageUri: "https://example.com/img.png",
    });
    const odds = m.attributes.find((a) => a.trait_type === "Odds");
    expect(odds?.value).toBe("2.42");
  });

  it("includes edition in the name and sets symbol to KICK", () => {
    const m = buildMetadata({
      team: "Spain",
      matchName: "France v Spain",
      marketLabel: "RESULT",
      betLabel: "Spain",
      oddsX1000: 3000,
      rarity: "rare",
      edition: 42,
      result: "won",
      imageUri: "https://example.com/img.png",
    });
    expect(m.name).toContain("42");
    expect(m.symbol).toBe("KICK");
    expect(m.image).toBe("https://example.com/img.png");
  });

  it("includes all 8 required attributes", () => {
    const m = buildMetadata({
      team: "England",
      matchName: "England v Wales",
      marketLabel: "OVER/UNDER",
      betLabel: "Over 2.5",
      oddsX1000: 1850,
      rarity: "common",
      edition: 1,
      result: "lost",
      imageUri: "https://example.com/img.png",
    });
    const traitTypes = m.attributes.map((a) => a.trait_type).sort();
    expect(traitTypes).toEqual(
      ["Edition", "Market", "Match", "Odds", "Pick", "Rarity", "Result", "Team"].sort()
    );
  });
});
