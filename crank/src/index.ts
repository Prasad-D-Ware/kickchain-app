import "dotenv/config";
import * as fs from "fs";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { loadConfig } from "./config";
import { RealTxLineFeed } from "./txline/client";
import { KickchainClientV2 } from "./chain/kickchainClientV2";
import { runCrankV2Once } from "./crankV2";
import { makeUploader } from "./nft/uploader";
import { makeCoreMinter } from "./nft/coreMint";
import { MintLedger } from "./nft/mintLedger";
import { renderCardPng } from "./nft/renderCard";
import { runMintPassOnce, type FixtureMeta, type TrackedMarket } from "./nft/mintPass";

// World Cup fixture metadata for the mint pass card/metadata labels.
const FIXTURES: Record<number, FixtureMeta> = {
  18257739: { home: "Spain", away: "Argentina", round: "Final" },
  18257865: { home: "France", away: "England", round: "Third place" },
  18237038: { home: "France", away: "Spain", round: "Semi-final" },
  18241006: { home: "England", away: "Argentina", round: "Semi-final" },
};

const TRACKED_MARKETS: TrackedMarket[] = [
  { marketType: 0, subjectId: 0 }, // RESULT
  { marketType: 1, subjectId: 0 }, // OVER/UNDER
  { marketType: 2, subjectId: 0 }, // BTTS
];

async function main() {
  const cfg = loadConfig(process.env);
  const wallet = Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(fs.readFileSync(cfg.walletPath, "utf8")))
  );
  const connection = new Connection(cfg.rpcUrl, "confirmed");

  const feed = new RealTxLineFeed(cfg, wallet, connection);
  await feed.connect();
  console.log("TxLINE connected. API token acquired.");

  const chain = new KickchainClientV2(connection, wallet, new PublicKey(cfg.kickchainProgramId));

  const mintDeps = {
    chain,
    uploader: makeUploader(process.env),
    minter: makeCoreMinter(cfg.rpcUrl, Array.from(wallet.secretKey)),
    ledger: new MintLedger(),
    render: renderCardPng,
    fixtures: FIXTURES,
  };

  // World Cup fixture ids to track. Set via TRACK_FIXTURES=csv, or discover from feed.getFixtures.
  const fixtureIds = (process.env.TRACK_FIXTURES ?? "")
    .split(",")
    .map((s) => Number(s.trim()))
    .filter(Boolean);

  const tick = async () => {
    try {
      const report = await runCrankV2Once({ feed, chain, fixtureIds });
      console.log("crank tick:", report);
    } catch (e) {
      console.error("crank tick error:", e);
    }
    try {
      const mintReport = await runMintPassOnce(mintDeps, fixtureIds, TRACKED_MARKETS);
      console.log("mint pass:", mintReport);
    } catch (e) {
      console.error("mint pass error:", e);
    }
  };
  await tick();
  setInterval(tick, cfg.pollMs);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
