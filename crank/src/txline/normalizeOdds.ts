export const PRICE_SCALE = 1000; // TxLINE Prices are decimal odds x1000 (confirmed on live WC data)

export interface OddsPayload {
  FixtureId: number;
  Ts: number;
  SuperOddsType: string;
  MarketPeriod?: string | null;
  PriceNames: string[];
  Prices: number[];
}

export interface MatchOdds {
  home: number;
  draw: number;
  away: number;
}

// Participant-1 outcome names (home when Participant1IsHome).
const P1 = new Set(["1", "home", "h", "part1"]);
const DRAW = new Set(["x", "draw", "d", "tie"]);
// Participant-2 outcome names (away when Participant1IsHome).
const P2 = new Set(["2", "away", "a", "part2"]);

function is1x2(p: OddsPayload): boolean {
  if (p.PriceNames.length !== 3 || p.Prices.length !== 3) return false;
  const names = p.PriceNames.map((n) => n.trim().toLowerCase());
  return (
    names.some((n) => P1.has(n)) &&
    names.some((n) => DRAW.has(n)) &&
    names.some((n) => P2.has(n))
  );
}

// Full-match market only: TxLINE encodes the full match as MarketPeriod null/empty;
// half/period markets carry e.g. "half=1".
function isFullMatch(p: OddsPayload): boolean {
  const period = (p.MarketPeriod ?? "").toString().trim();
  return period === "" || /ft|full/i.test(period);
}

/**
 * Extract the full-match 1X2 odds (decimal x1000) mapped to home/draw/away.
 * `part1`/`part2` map to home/away via `participant1IsHome` (default true).
 */
export function extractMatchOdds(
  payloads: OddsPayload[],
  participant1IsHome = true
): MatchOdds | null {
  const candidates = payloads.filter((p) => is1x2(p) && isFullMatch(p)).sort((a, b) => b.Ts - a.Ts);
  const p = candidates[0];
  if (!p) return null;

  let p1: number | undefined;
  let draw: number | undefined;
  let p2: number | undefined;
  p.PriceNames.forEach((rawName, i) => {
    const n = rawName.trim().toLowerCase();
    const price = Math.round(p.Prices[i]);
    if (P1.has(n)) p1 = price;
    else if (DRAW.has(n)) draw = price;
    else if (P2.has(n)) p2 = price;
  });
  if (p1 == null || draw == null || p2 == null) return null;

  return {
    home: participant1IsHome ? p1 : p2,
    draw,
    away: participant1IsHome ? p2 : p1,
  };
}
