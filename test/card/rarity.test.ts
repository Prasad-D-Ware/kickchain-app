import { describe, it, expect } from "vitest";
import { rarityFromOdds, rarityTheme } from "../../components/card/rarity";

describe("rarityFromOdds", () => {
  it("returns 'common' for odds < 2000", () => {
    expect(rarityFromOdds(1500)).toBe("common");
    expect(rarityFromOdds(1999)).toBe("common");
  });

  it("returns 'rare' for odds 2000-3499", () => {
    expect(rarityFromOdds(2000)).toBe("rare");
    expect(rarityFromOdds(2500)).toBe("rare");
  });

  it("returns 'epic' for odds 3500-6999", () => {
    expect(rarityFromOdds(3500)).toBe("epic");
    expect(rarityFromOdds(4500)).toBe("epic");
  });

  it("returns 'legendary' for odds >= 7000", () => {
    expect(rarityFromOdds(7000)).toBe("legendary");
    expect(rarityFromOdds(12000)).toBe("legendary");
  });
});

describe("rarityTheme", () => {
  it("returns correct theme for legendary", () => {
    const theme = rarityTheme("legendary");
    expect(theme.weight).toBe(5);
    expect(theme.accent).toBe("#f2c14e");
    expect(theme.frame).toBe("#f8e6b0");
    expect(theme.foil).toBe("holo");
  });

  it("returns correct theme for common", () => {
    const theme = rarityTheme("common");
    expect(theme.foil).toBe("none");
    expect(theme.accent).toBe("#9aa6bd");
    expect(theme.frame).toBe("#3a4150");
    expect(theme.weight).toBe(1);
  });

  it("returns correct theme for rare", () => {
    const theme = rarityTheme("rare");
    expect(theme.foil).toBe("streak");
    expect(theme.accent).toBe("#5b9bff");
    expect(theme.frame).toBe("#2f6bd6");
    expect(theme.weight).toBe(2);
  });

  it("returns correct theme for epic", () => {
    const theme = rarityTheme("epic");
    expect(theme.foil).toBe("holo");
    expect(theme.accent).toBe("#a78bff");
    expect(theme.frame).toBe("#7c4dff");
    expect(theme.weight).toBe(3);
  });
});
