import type { TxLineFeed } from "./txline/client";
import type { KickchainClient } from "./chain/kickchainClient";
import { extractMatchOdds } from "./txline/normalizeOdds";
import { deriveResult } from "./txline/normalizeResult";

export interface CrankReport {
  updated: number[];
  settled: number[];
}

export async function runCrankOnce(deps: {
  feed: TxLineFeed;
  chain: Pick<KickchainClient, "getMatch" | "initMatch" | "updateMatchOdds" | "settleMatch">;
  fixtureIds: number[];
}): Promise<CrankReport> {
  const report: CrankReport = { updated: [], settled: [] };

  for (const fixtureId of deps.fixtureIds) {
    // 1) Post latest odds if a live/scheduled 1X2 market exists.
    const odds = extractMatchOdds(await deps.feed.getOdds(fixtureId));
    if (odds) {
      const existing = await deps.chain.getMatch(fixtureId);
      if (!existing) {
        await deps.chain.initMatch(fixtureId, Math.floor(Date.now() / 1000), odds);
      }
      await deps.chain.updateMatchOdds(fixtureId, 1, odds);
      report.updated.push(fixtureId);
    }

    // 2) Settle the match if TxLINE reports it final.
    const result = deriveResult(await deps.feed.getScores(fixtureId));
    if (result != null) {
      const m = await deps.chain.getMatch(fixtureId);
      if (m && m.status !== 2) {
        await deps.chain.settleMatch(fixtureId, result);
        report.settled.push(fixtureId);
      }
    }
  }

  return report;
}
