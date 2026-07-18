import { describe, it, expect } from "vitest";
import {
  extractFinalScore,
  marketResultIndex,
  MARKET_RESULT,
  MARKET_OVER_UNDER,
  MARKET_BTTS,
  MARKET_TEAM_2PLUS,
} from "../src/settle/marketResult";
import type { ScoreRecord } from "../src/txline/normalizeResult";

const finalised = (p1Home: boolean, g1: number, g2: number, ts = 9): ScoreRecord => ({
  action: "game_finalised",
  statusId: 100,
  ts,
  participant1IsHome: p1Home,
  participant1Goals: g1,
  participant2Goals: g2,
});

describe("extractFinalScore", () => {
  it("returns null when no finalised record exists", () => {
    expect(extractFinalScore([])).toBeNull();
    expect(
      extractFinalScore([{ ...finalised(true, 1, 0), action: "live", statusId: 5 }])
    ).toBeNull();
  });

  it("maps participant goals to home/away and picks the latest final", () => {
    // participant1 is away here, so goals are swapped.
    const scores = [finalised(false, 3, 1, 5), finalised(false, 2, 2, 9)];
    expect(extractFinalScore(scores)).toEqual({ homeGoals: 2, awayGoals: 2 });
  });
});

describe("marketResultIndex", () => {
  it("RESULT: home win -> 0, draw -> 1, away win -> 2", () => {
    expect(marketResultIndex(MARKET_RESULT, 0, 0, { homeGoals: 2, awayGoals: 0 })).toBe(0);
    expect(marketResultIndex(MARKET_RESULT, 0, 0, { homeGoals: 1, awayGoals: 1 })).toBe(1);
    expect(marketResultIndex(MARKET_RESULT, 0, 0, { homeGoals: 0, awayGoals: 2 })).toBe(2);
  });

  it("OVER_UNDER 2.5: 3 goals -> over(0), 2 goals -> under(1)", () => {
    expect(marketResultIndex(MARKET_OVER_UNDER, 25, 0, { homeGoals: 2, awayGoals: 1 })).toBe(0);
    expect(marketResultIndex(MARKET_OVER_UNDER, 25, 0, { homeGoals: 1, awayGoals: 1 })).toBe(1);
    expect(marketResultIndex(MARKET_OVER_UNDER, 25, 0, { homeGoals: 0, awayGoals: 0 })).toBe(1);
  });

  it("BTTS: both score -> yes(0), one blanks -> no(1)", () => {
    expect(marketResultIndex(MARKET_BTTS, 0, 0, { homeGoals: 1, awayGoals: 2 })).toBe(0);
    expect(marketResultIndex(MARKET_BTTS, 0, 0, { homeGoals: 3, awayGoals: 0 })).toBe(1);
  });

  it("TEAM_2PLUS: subject 0=home, 1=away; 2+ goals -> yes(0)", () => {
    expect(marketResultIndex(MARKET_TEAM_2PLUS, 0, 0, { homeGoals: 2, awayGoals: 0 })).toBe(0);
    expect(marketResultIndex(MARKET_TEAM_2PLUS, 0, 0, { homeGoals: 1, awayGoals: 3 })).toBe(1);
    expect(marketResultIndex(MARKET_TEAM_2PLUS, 0, 1, { homeGoals: 1, awayGoals: 3 })).toBe(0);
  });

  it("throws on an unknown market type", () => {
    expect(() => marketResultIndex(99, 0, 0, { homeGoals: 0, awayGoals: 0 })).toThrow();
  });
});
