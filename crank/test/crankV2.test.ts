import { describe, it, expect } from "vitest";
import { PublicKey } from "@solana/web3.js";
import { runCrankV2Once } from "../src/crankV2";
import { MockTxLineFeed } from "../src/txline/client";
import { STATUS_LIVE, STATUS_FINAL, type MarketView, type PredictionView } from "../src/chain/kickchainClientV2";

// A tiny in-memory chain: three open markets (result/OU/BTTS) for fixture 1,
// each with one open prediction. settleMarket flips status; settlePrediction flips settled.
function fakeChain() {
  // Distinct 32-byte fill per id keeps every account address unique.
  const addr = (fill: number) => new PublicKey(Buffer.alloc(32, fill & 0xff));
  const markets = new Map<string, MarketView>();
  const preds = new Map<string, PredictionView[]>();

  const mk = (marketType: number, line: number) => {
    const key = `1:${marketType}:0`;
    const address = addr(10 + marketType);
    markets.set(key, {
      fixtureId: 1, marketType, subjectId: 0, line, kickoffTs: 0,
      status: STATUS_LIVE, odds: [1000, 1000, 1000], result: 0, mintCount: 1, address,
    });
    preds.set(address.toBase58(), [
      { address: addr(20 + marketType), user: addr(99), market: address, fixtureId: 1, marketType, pick: 0, settled: false, won: false, oddsAtPick: 1000, rarity: 0, edition: 1 },
    ]);
  };
  mk(0, 0); mk(1, 25); mk(2, 0);

  const calls = { settleMarket: [] as any[], settlePrediction: 0, updateMarketOdds: [] as number[] };

  return {
    calls, markets,
    getMarket: async (f: number, mt: number, sub: number) => markets.get(`${f}:${mt}:${sub}`) ?? null,
    updateMarketOdds: async (f: number) => { calls.updateMarketOdds.push(f); return "sig"; },
    settleMarket: async (f: number, mt: number, sub: number, r: number) => {
      calls.settleMarket.push({ mt, r });
      markets.get(`${f}:${mt}:${sub}`)!.status = STATUS_FINAL;
      return "sig";
    },
    settlePrediction: async (_f: number, mt: number, _sub: number, pred: PublicKey) => {
      calls.settlePrediction += 1;
      for (const list of preds.values()) for (const p of list) if (p.address.equals(pred)) p.settled = true;
      return "sig";
    },
    getMarketPredictions: async (market: PublicKey) => preds.get(market.toBase58()) ?? [],
  } as any;
}

describe("runCrankV2Once", () => {
  it("refreshes 1X2 odds, settles all markets, and settles their predictions", async () => {
    const feed = new MockTxLineFeed({
      fixtures: [],
      odds: { 1: [{ FixtureId: 1, Ts: 2, SuperOddsType: "1X2", MarketPeriod: "FT", PriceNames: ["1", "X", "2"], Prices: [2000, 3200, 3600] }] },
      // home 2, away 1 -> home win / over 2.5 / both scored
      scores: { 1: [{ action: "game_finalised", statusId: 100, ts: 9, participant1IsHome: true, participant1Goals: 2, participant2Goals: 1 }] },
    });
    const chain = fakeChain();

    const report = await runCrankV2Once({ feed, chain, fixtureIds: [1] });

    expect(report.oddsUpdated).toEqual([1]);
    // result -> 0 (home win), over/under -> 0 (over 2.5), btts -> 0 (both scored)
    expect(chain.calls.settleMarket).toEqual([
      { mt: 0, r: 0 }, { mt: 1, r: 0 }, { mt: 2, r: 0 },
    ]);
    expect(report.marketsSettled).toEqual(["1:0:0", "1:1:0", "1:2:0"]);
    expect(report.predictionsSettled).toBe(3);
    expect(chain.calls.settlePrediction).toBe(3);
  });

  it("does nothing to settle before the fixture is finalised", async () => {
    const feed = new MockTxLineFeed({
      fixtures: [],
      odds: { 1: [{ FixtureId: 1, Ts: 2, SuperOddsType: "1X2", MarketPeriod: "FT", PriceNames: ["1", "X", "2"], Prices: [2000, 3200, 3600] }] },
      scores: { 1: [] },
    });
    const chain = fakeChain();

    const report = await runCrankV2Once({ feed, chain, fixtureIds: [1] });

    expect(report.oddsUpdated).toEqual([1]); // odds still refreshed
    expect(report.marketsSettled).toEqual([]);
    expect(report.predictionsSettled).toBe(0);
  });
});
