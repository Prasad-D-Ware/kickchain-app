import { describe, it, expect } from "vitest";
import { extractMatchOdds } from "../src/txline/normalizeOdds";

const base = { FixtureId: 1, Ts: 1, SuperOddsType: "1X2", MarketPeriod: null };

describe("extractMatchOdds", () => {
  it("maps a 1/X/2 market to home/draw/away", () => {
    const out = extractMatchOdds([
      { ...base, PriceNames: ["1", "X", "2"], Prices: [2500, 3200, 2800] },
    ]);
    expect(out).toEqual({ home: 2500, draw: 3200, away: 2800 });
  });

  it("handles Home/Draw/Away naming and unordered names", () => {
    const out = extractMatchOdds([
      { ...base, PriceNames: ["Away", "Home", "Draw"], Prices: [2800, 2500, 3200] },
    ]);
    expect(out).toEqual({ home: 2500, draw: 3200, away: 2800 });
  });

  it("handles the real TxLINE part1/draw/part2 full-match market", () => {
    const out = extractMatchOdds([
      { ...base, SuperOddsType: "1X2_PARTICIPANT_RESULT", PriceNames: ["part1", "draw", "part2"], Prices: [2421, 3420, 3395] },
    ]);
    expect(out).toEqual({ home: 2421, draw: 3420, away: 3395 });
  });

  it("swaps part1/part2 to away/home when participant1 is the away side", () => {
    const out = extractMatchOdds(
      [{ ...base, PriceNames: ["part1", "draw", "part2"], Prices: [2421, 3420, 3395] }],
      false // participant1 is away
    );
    expect(out).toEqual({ home: 3395, draw: 3420, away: 2421 });
  });

  it("ignores half-period 1X2 and prefers the full-match market", () => {
    const out = extractMatchOdds([
      { ...base, MarketPeriod: "half=1", PriceNames: ["part1", "draw", "part2"], Prices: [3177, 2280, 4054] },
      { ...base, Ts: 2, MarketPeriod: null, PriceNames: ["part1", "draw", "part2"], Prices: [2421, 3420, 3395] },
    ]);
    expect(out).toEqual({ home: 2421, draw: 3420, away: 3395 });
  });

  it("returns null when no 1X2 market is present", () => {
    const out = extractMatchOdds([
      { ...base, SuperOddsType: "OverUnder", PriceNames: ["Over", "Under"], Prices: [1900, 1900] },
    ]);
    expect(out).toBeNull();
  });
});
