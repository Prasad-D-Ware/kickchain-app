import type { Rarity } from "./rarity";

export interface MetadataInput {
  team: string;
  matchName: string;
  marketLabel: string;
  betLabel: string;
  oddsX1000: number;
  rarity: Rarity;
  edition: number;
  result: string;
  imageUri: string;
}

export interface CoreMetadata {
  name: string;
  symbol: string;
  description: string;
  image: string;
  attributes: { trait_type: string; value: string | number }[];
}

function formatOdds(oddsX1000: number): string {
  return (oddsX1000 / 1000).toFixed(2);
}

export function buildMetadata(input: MetadataInput): CoreMetadata {
  const name = `Kickchain · ${input.team} (${input.marketLabel}) #${input.edition}`;
  const description = `A Kickchain prediction NFT for ${input.matchName}: ${input.betLabel} (${input.marketLabel}).`;

  return {
    name,
    symbol: "KICK",
    description,
    image: input.imageUri,
    attributes: [
      { trait_type: "Team", value: input.team },
      { trait_type: "Match", value: input.matchName },
      { trait_type: "Market", value: input.marketLabel },
      { trait_type: "Pick", value: input.betLabel },
      { trait_type: "Odds", value: formatOdds(input.oddsX1000) },
      { trait_type: "Rarity", value: input.rarity },
      { trait_type: "Edition", value: input.edition },
      { trait_type: "Result", value: input.result },
    ],
  };
}
