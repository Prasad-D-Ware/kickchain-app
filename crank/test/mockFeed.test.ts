import { describe, it, expect } from "vitest";
import { MockTxLineFeed } from "../src/txline/client";

describe("MockTxLineFeed", () => {
  it("returns the fixtures/odds/scores it was seeded with", async () => {
    const feed = new MockTxLineFeed({
      fixtures: [{ FixtureId: 1, StartTime: 100, Participant1: "A", Participant2: "B", Participant1IsHome: true }],
      odds: { 1: [{ FixtureId: 1, Ts: 1, SuperOddsType: "1X2", MarketPeriod: "FT", PriceNames: ["1", "X", "2"], Prices: [2000, 3000, 4000] }] },
      scores: { 1: [{ action: "game_finalised", statusId: 100, ts: 5, participant1IsHome: true, participant1Goals: 2, participant2Goals: 0 }] },
    });
    expect((await feed.getFixtures(0, 0))[0].FixtureId).toBe(1);
    expect((await feed.getOdds(1))[0].Prices).toEqual([2000, 3000, 4000]);
    expect((await feed.getScores(1))[0].statusId).toBe(100);
  });
});
