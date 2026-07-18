// Pure settlement logic for v2 match-level markets.
// Given a market's type/line/subject and the final score, compute the winning
// option index (0-2) the on-chain `settle_market` expects. Kept free of any
// Solana/network dependency so it is trivially unit-testable.

import type { ScoreRecord } from "../txline/normalizeResult";

// Must mirror the on-chain `market_type` values (see programs/kickchain/src/lib.rs).
export const MARKET_RESULT = 0; // 1X2: [home, draw, away]
export const MARKET_OVER_UNDER = 1; // total goals over/under `line`: [over, under]
export const MARKET_BTTS = 2; // both teams to score: [yes, no]
export const MARKET_TEAM_2PLUS = 3; // subject team scores 2+: [yes, no]

export interface FinalScore {
  homeGoals: number;
  awayGoals: number;
}

// Pull the final home/away goals from a fixture's TxLINE score feed.
// Returns null until the game is finalised (statusId 100), matching deriveResult.
export function extractFinalScore(scores: ScoreRecord[]): FinalScore | null {
  const final = scores
    .filter((s) => s.action === "game_finalised" && s.statusId === 100)
    .sort((a, b) => b.ts - a.ts)[0];
  if (!final) return null;

  return {
    homeGoals: final.participant1IsHome ? final.participant1Goals : final.participant2Goals,
    awayGoals: final.participant1IsHome ? final.participant2Goals : final.participant1Goals,
  };
}

// Winning option index for a market, or throws on an unknown market type.
// `line` is goals x10 (25 => 2.5), matching how init_market stores it.
// `subjectId` selects the team for MARKET_TEAM_2PLUS: 0 => home, 1 => away.
export function marketResultIndex(
  marketType: number,
  line: number,
  subjectId: number,
  score: FinalScore
): number {
  const { homeGoals: h, awayGoals: a } = score;
  switch (marketType) {
    case MARKET_RESULT:
      return h > a ? 0 : h < a ? 2 : 1;
    case MARKET_OVER_UNDER:
      // Integer goals can never equal a .5 line, so ties are impossible.
      return (h + a) * 10 > line ? 0 : 1;
    case MARKET_BTTS:
      return h >= 1 && a >= 1 ? 0 : 1;
    case MARKET_TEAM_2PLUS:
      return (subjectId === 0 ? h : a) >= 2 ? 0 : 1;
    default:
      throw new Error(`marketResultIndex: unknown market_type ${marketType}`);
  }
}
