import { TRACKED } from "../../solanaLib/fixtureMap";

export interface SetProgress {
  key: string;
  label: string;
  owned: number;
  total: number;
  complete: boolean;
}

/**
 * Derives set/album completion progress from a user's owned predictions.
 *
 * - Returns one team set per tracked fixture (with all 3 market types needed for completion)
 * - Returns a WC26 album set (combining all tracked fixtures × market types)
 *
 * @param preds - Array of predictions in minimal shape { fixtureId, marketType }
 * @returns Array of SetProgress for team sets + WC26 album
 */
export function deriveSets(preds: { fixtureId: number; marketType: number }[]): SetProgress[] {
  // Build a set of distinct (fixtureId, marketType) combinations from predictions
  const ownedPairs = new Set<string>();
  for (const pred of preds) {
    // Only count tracked fixtures
    if (TRACKED.some(t => t.fixtureId === pred.fixtureId)) {
      ownedPairs.add(`${pred.fixtureId}|${pred.marketType}`);
    }
  }

  const sets: SetProgress[] = [];

  // Add a team set for each tracked fixture
  for (const fixture of TRACKED) {
    const label = `${fixture.home} v ${fixture.away}`;
    const key = `fixture-${fixture.fixtureId}`;

    // Count distinct market types owned for this fixture
    const ownedMarkets = new Set<number>();
    for (const pred of preds) {
      if (pred.fixtureId === fixture.fixtureId) {
        ownedMarkets.add(pred.marketType);
      }
    }

    const owned = ownedMarkets.size;
    const total = 3; // 3 market types: result, over_under, btts

    sets.push({
      key,
      label,
      owned,
      total,
      complete: owned === total,
    });
  }

  // Add WC26 album set
  const albumTotal = TRACKED.length * 3; // All tracked fixtures × 3 markets
  sets.push({
    key: "wc26-album",
    label: "World Cup 2026",
    owned: ownedPairs.size,
    total: albumTotal,
    complete: ownedPairs.size === albumTotal,
  });

  return sets;
}
