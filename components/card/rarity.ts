export type Rarity = "common" | "rare" | "epic" | "legendary";

export const RARITY: Rarity[] = ["common", "rare", "epic", "legendary"];

/**
 * Determine rarity tier from odds (stored as decimal × 1000).
 * Bands (inclusive lower bound):
 * - < 2000 → "common"
 * - 2000–3499 → "rare"
 * - 3500–6999 → "epic"
 * - >= 7000 → "legendary"
 */
export function rarityFromOdds(oddsX1000: number): Rarity {
  if (oddsX1000 < 2000) {
    return "common";
  } else if (oddsX1000 < 3500) {
    return "rare";
  } else if (oddsX1000 < 7000) {
    return "epic";
  } else {
    return "legendary";
  }
}

export interface RarityTheme {
  accent: string;
  frame: string;
  foil: "none" | "streak" | "holo";
  weight: number;
}

/**
 * Get design tokens for a rarity tier.
 * weight is the leaderboard points multiplier for a won card of this rarity.
 */
export function rarityTheme(r: Rarity): RarityTheme {
  switch (r) {
    case "common":
      return {
        accent: "#9aa6bd",
        frame: "#3a4150",
        foil: "none",
        weight: 1,
      };
    case "rare":
      return {
        accent: "#5b9bff",
        frame: "#2f6bd6",
        foil: "streak",
        weight: 2,
      };
    case "epic":
      return {
        accent: "#a78bff",
        frame: "#7c4dff",
        foil: "holo",
        weight: 3,
      };
    case "legendary":
      return {
        accent: "#f2c14e",
        frame: "#f8e6b0",
        foil: "holo",
        weight: 5,
      };
  }
}
