// v2 crank tick: keep the on-chain result (1X2) market's odds fresh from TxLINE,
// and once a fixture is finalised, settle every market for it (result / over-under /
// BTTS / team-2+) plus all predictions on those markets.
//
// Odds: the free TxLINE feed only reliably carries the 1X2 market, so that is the
// only market whose odds we refresh live. Over/Under, BTTS and team-2+ markets are
// seeded once (crank/scripts/seedMarketsV2.ts) and settled here from the final score.

import type { TxLineFeed } from "./txline/client";
import type { KickchainClientV2, MarketView } from "./chain/kickchainClientV2";
import { STATUS_LIVE, STATUS_FINAL, MARKET_RESULT } from "./chain/kickchainClientV2";
import { extractMatchOdds } from "./txline/normalizeOdds";
import { extractFinalScore, marketResultIndex } from "./settle/marketResult";

export interface CrankV2Report {
  oddsUpdated: number[]; // fixtureIds whose 1X2 odds were refreshed
  marketsSettled: string[]; // "fixtureId:marketType:subjectId" settled this tick
  predictionsSettled: number; // count of predictions settled this tick
}

type Chain = Pick<
  KickchainClientV2,
  | "getMarket"
  | "updateMarketOdds"
  | "settleMarket"
  | "settlePrediction"
  | "getMarketPredictions"
>;

// The markets we track per fixture. Subject 0 for all (match-level; team-2+ uses
// subject 0 = home by convention). Kept in sync with seedMarketsV2.ts.
const TRACKED_MARKETS: { marketType: number; subjectId: number }[] = [
  { marketType: 0, subjectId: 0 }, // result (1X2)
  { marketType: 1, subjectId: 0 }, // over/under 2.5
  { marketType: 2, subjectId: 0 }, // BTTS
];

export async function runCrankV2Once(deps: {
  feed: TxLineFeed;
  chain: Chain;
  fixtureIds: number[];
}): Promise<CrankV2Report> {
  const report: CrankV2Report = { oddsUpdated: [], marketsSettled: [], predictionsSettled: 0 };

  for (const fixtureId of deps.fixtureIds) {
    // 1) Refresh 1X2 odds while the result market is still open.
    const resultMarket = await deps.chain.getMarket(fixtureId, MARKET_RESULT, 0);
    if (resultMarket && resultMarket.status !== STATUS_FINAL) {
      const odds = extractMatchOdds(await deps.feed.getOdds(fixtureId));
      if (odds) {
        await deps.chain.updateMarketOdds(fixtureId, MARKET_RESULT, 0, STATUS_LIVE, [
          odds.home,
          odds.draw,
          odds.away,
        ]);
        report.oddsUpdated.push(fixtureId);
      }
    }

    // 2) Settle every market for the fixture once the game is finalised.
    const score = extractFinalScore(await deps.feed.getScores(fixtureId));
    if (!score) continue;

    for (const { marketType, subjectId } of TRACKED_MARKETS) {
      const market = await deps.chain.getMarket(fixtureId, marketType, subjectId);
      if (!market) continue;

      if (market.status !== STATUS_FINAL) {
        const resultIndex = marketResultIndex(marketType, market.line, subjectId, score);
        await deps.chain.settleMarket(fixtureId, marketType, subjectId, resultIndex);
        report.marketsSettled.push(`${fixtureId}:${marketType}:${subjectId}`);
      }

      // Settle any not-yet-settled predictions on this (now final) market.
      const predictions = await deps.chain.getMarketPredictions(market.address);
      for (const p of predictions) {
        if (p.settled) continue;
        await deps.chain.settlePrediction(fixtureId, marketType, subjectId, p.address);
        report.predictionsSettled += 1;
      }
    }
  }

  return report;
}

export type { MarketView };
