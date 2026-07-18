import type { ImageSourcePropType } from "react-native";
import type { Rarity } from "@/components/card/rarity";

// Bundled hero art per rarity — the SAME images used by the crank NFT renderer
// (crank/art/heroes/*-1.png), so the in-app card matches the minted NFT.
const ART: Record<Rarity, ImageSourcePropType> = {
  common: require("@/assets/cardart/common-v2.png"),
  rare: require("@/assets/cardart/rare-v2.png"),
  epic: require("@/assets/cardart/epic-v2.png"),
  legendary: require("@/assets/cardart/legendary-v2.png"),
};

export function cardArt(rarity: Rarity): ImageSourcePropType {
  return ART[rarity];
}
