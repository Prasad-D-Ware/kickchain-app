// Maps app match ids <-> TxLINE fixture_id (the on-chain Match key), with team labels
// for the on-chain "Live matches" screen. These are the real WC 2026 fixtures the crank
// tracks and posts on-chain; expand from feed.getFixtures (competition 72) as needed.
export type TrackedFixture = {
  matchId: string;
  fixtureId: number;
  home: string;
  away: string;
  round: string;
  date: string;
};

export const TRACKED: TrackedFixture[] = [
  { matchId: "wc-final-esp-arg", fixtureId: 18257739, home: "Spain", away: "Argentina", round: "Final", date: "Jul 19" },
  { matchId: "wc-3rd-fra-eng", fixtureId: 18257865, home: "France", away: "England", round: "Third place", date: "Jul 19" },
];

const toFixture = new Map(TRACKED.map((t) => [t.matchId, t.fixtureId]));
const toMatch = new Map(TRACKED.map((t) => [t.fixtureId, t.matchId]));

export function matchIdToFixtureId(matchId: string): number | null {
  return toFixture.get(matchId) ?? null;
}
export function fixtureIdToMatchId(fixtureId: number): string | null {
  return toMatch.get(fixtureId) ?? null;
}

const byFixture = new Map(TRACKED.map((t) => [t.fixtureId, t]));
export function fixtureMeta(fixtureId: number): TrackedFixture | null {
  return byFixture.get(fixtureId) ?? null;
}

// Flag emoji per tracked nation (fallback ⚽).
const FLAGS: Record<string, string> = {
  France: "🇫🇷",
  Spain: "🇪🇸",
  England: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
  Argentina: "🇦🇷",
};
export function teamFlag(name: string): string {
  return FLAGS[name] ?? "⚽";
}
