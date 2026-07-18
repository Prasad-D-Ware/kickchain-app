export type Rarity = "common" | "rare" | "epic" | "legendary";
export const RARITY: readonly Rarity[] = ["common", "rare", "epic", "legendary"];
const WEIGHT: Record<Rarity, number> = { common: 1, rare: 2, epic: 3, legendary: 5 };
export function rarityWeight(r: Rarity): number { return WEIGHT[r]; }
export function rarityFromOdds(oddsX1000: number): Rarity {
  if (oddsX1000 >= 7000) return "legendary";
  if (oddsX1000 >= 3500) return "epic";
  if (oddsX1000 >= 2000) return "rare";
  return "common";
}
