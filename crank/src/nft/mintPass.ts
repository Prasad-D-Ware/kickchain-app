import { RARITY, rarityFromOdds, type Rarity } from "./rarity";
import { assignArt } from "./artPool";
import { buildMetadata } from "./metadata";
import type { CardData } from "./renderCard";
import type { Uploader } from "./uploader";
import type { CoreMinter } from "./coreMint";
import type { MintLedger } from "./mintLedger";
import type { KickchainClientV2, MarketView, PredictionView } from "../chain/kickchainClientV2";

export interface FixtureMeta {
  home: string;
  away: string;
  round: string;
}

export interface TrackedMarket {
  marketType: number;
  subjectId: number;
}

/** Minimal surface of KickchainClientV2 this module depends on — lets tests fake it. */
export type MintChain = Pick<KickchainClientV2, "getMarket" | "getMarketPredictions">;

export interface MintDeps {
  chain: MintChain;
  uploader: Uploader;
  minter: CoreMinter;
  ledger: MintLedger;
  render: (c: CardData) => Promise<Buffer>;
  fixtures: Record<number, FixtureMeta>;
}

interface PickLabels {
  marketLabel: string;
  betLabel: string;
  subject: string;
}

/** Maps (marketType, pick) -> labels per the canonical Phase 6 presentation table. */
function labelsFor(
  marketType: number,
  pick: number,
  fixture: FixtureMeta,
  matchName: string
): PickLabels {
  switch (marketType) {
    case 0: // RESULT
      if (pick === 0)
        return { marketLabel: "Match result · full time", betLabel: fixture.home, subject: fixture.home };
      if (pick === 1)
        return { marketLabel: "Match result · full time", betLabel: "Draw", subject: "Draw" };
      return { marketLabel: "Match result · full time", betLabel: fixture.away, subject: fixture.away };
    case 1: // OVER/UNDER
      return {
        marketLabel: "Over / Under · 2.5 goals",
        betLabel: pick === 0 ? "Over 2.5" : "Under 2.5",
        subject: pick === 0 ? "Over 2.5" : "Under 2.5",
      };
    case 2: // BTTS
      return {
        marketLabel: "Both teams to score",
        betLabel: pick === 0 ? "Both score · Yes" : "Both score · No",
        subject: pick === 0 ? "Both score · Yes" : "Both score · No",
      };
    default:
      throw new Error(`mintPass: unsupported marketType ${marketType}`);
  }
}

function rarityFor(prediction: PredictionView, oddsX1000: number): Rarity {
  const fromChain = RARITY[prediction.rarity];
  return fromChain ?? rarityFromOdds(oddsX1000);
}

async function mintPrediction(
  deps: MintDeps,
  market: MarketView,
  prediction: PredictionView,
  fixture: FixtureMeta
): Promise<{ prediction: string; assetId: string }> {
  const matchName = `${fixture.home} v ${fixture.away}`;
  const oddsX1000 = market.odds[prediction.pick] ?? prediction.oddsAtPick;
  const { marketLabel, betLabel, subject } = labelsFor(
    prediction.marketType,
    prediction.pick,
    fixture,
    matchName
  );
  const rarity = rarityFor(prediction, oddsX1000);
  const edition = prediction.edition;
  const serialShort = String(edition).padStart(4, "0");
  const result = prediction.settled ? (prediction.won ? "won" : "lost") : "pending";
  const predAddr = prediction.address.toBase58();
  const art = assignArt({
    marketType: prediction.marketType,
    rarity,
    subjectId: 0,
    seed: predAddr,
  });
  const artPngPath = `crank/art/${art.file}`;

  const cardData: CardData = {
    name: matchName,
    subject,
    marketLabel,
    betLabel,
    oddsX1000,
    rarity,
    edition,
    serialShort,
    artPngPath,
  };

  const png = await deps.render(cardData);
  const imageUri = await deps.uploader.uploadImage(png, `${predAddr}.png`);

  const metadata = buildMetadata({
    team: subject,
    matchName,
    marketLabel,
    betLabel,
    oddsX1000,
    rarity,
    edition,
    result,
    imageUri,
  });
  const metadataUri = await deps.uploader.uploadJson(metadata, `${predAddr}.json`);

  const assetId = await deps.minter.mint({
    name: metadata.name,
    uri: metadataUri,
    owner: prediction.user.toBase58(),
  });

  deps.ledger.put(predAddr, assetId);
  return { prediction: predAddr, assetId };
}

export async function runMintPassOnce(
  deps: MintDeps,
  fixtureIds: number[],
  trackedMarkets: TrackedMarket[]
): Promise<{ minted: { prediction: string; assetId: string }[] }> {
  const minted: { prediction: string; assetId: string }[] = [];

  for (const fixtureId of fixtureIds) {
    const fixture = deps.fixtures[fixtureId];
    if (!fixture) continue;

    for (const { marketType, subjectId } of trackedMarkets) {
      const market = await deps.chain.getMarket(fixtureId, marketType, subjectId);
      if (!market) continue;

      const predictions = await deps.chain.getMarketPredictions(market.address);
      for (const prediction of predictions) {
        const predAddr = prediction.address.toBase58();
        if (deps.ledger.has(predAddr)) continue;

        try {
          const minted1 = await mintPrediction(deps, market, prediction, fixture);
          minted.push(minted1);
        } catch (err) {
          console.error(`mintPass: failed to mint prediction ${predAddr}:`, err);
          continue;
        }
      }
    }
  }

  return { minted };
}
