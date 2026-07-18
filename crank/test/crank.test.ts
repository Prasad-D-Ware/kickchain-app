import { describe, it, expect, vi } from "vitest";
import { runCrankOnce } from "../src/crank";
import { MockTxLineFeed } from "../src/txline/client";

function fakeChain() {
  const calls: any = { updateMatchOdds: [], settleMatch: [] };
  return {
    calls,
    getMatch: vi.fn(async () => ({ status: 1 })), // exists, live
    initMatch: vi.fn(async () => "sig"),
    updateMatchOdds: vi.fn(async (id: number) => { calls.updateMatchOdds.push(id); return "sig"; }),
    settleMatch: vi.fn(async (id: number) => { calls.settleMatch.push(id); return "sig"; }),
    matchPda: vi.fn(),
    settlePrediction: vi.fn(),
  } as any;
}

describe("runCrankOnce", () => {
  it("posts odds for a live fixture and settles a finalised one", async () => {
    const feed = new MockTxLineFeed({
      fixtures: [],
      odds: { 1: [{ FixtureId: 1, Ts: 2, SuperOddsType: "1X2", MarketPeriod: "FT", PriceNames: ["1", "X", "2"], Prices: [2000, 3000, 4000] }] },
      scores: { 1: [{ action: "game_finalised", statusId: 100, ts: 9, participant1IsHome: true, participant1Goals: 2, participant2Goals: 0 }] },
    });
    const chain = fakeChain();
    const report = await runCrankOnce({ feed, chain, fixtureIds: [1] });
    expect(chain.calls.updateMatchOdds).toEqual([1]);
    expect(chain.calls.settleMatch).toEqual([1]);
    expect(report.settled).toEqual([1]);
  });
});
