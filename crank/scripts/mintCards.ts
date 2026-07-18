// Mint pass — one live pass over the tracked WC fixtures/markets on devnet.
// Reads un-minted predictions off-chain, renders + uploads a card per
// prediction, mints a Metaplex Core asset owned by the predictor, and
// records the mint in crank/state/minted.json so re-runs are idempotent.
//
// Run: npx tsx scripts/mintCards.ts   (uses ~/.config/solana/id.json as authority;
//      set PINATA_JWT for real IPFS pinning, otherwise falls back to MockUploader)

import "dotenv/config";
import * as fs from "fs";
import * as os from "os";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { KickchainClientV2 } from "../src/chain/kickchainClientV2";
import { makeUploader } from "../src/nft/uploader";
import { makeCoreMinter } from "../src/nft/coreMint";
import { MintLedger } from "../src/nft/mintLedger";
import { renderCardPng } from "../src/nft/renderCard";
import { runMintPassOnce, type FixtureMeta, type TrackedMarket } from "../src/nft/mintPass";

const RPC = process.env.RPC_URL ?? "https://api.devnet.solana.com";
const PROGRAM_ID = process.env.KICKCHAIN_PROGRAM_ID ?? "BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ";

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

function loadWallet(p: string): Keypair {
  const resolved = p.startsWith("~") ? p.replace("~", os.homedir()) : p;
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(resolved, "utf8"))));
}

async function main() {
  const authority = loadWallet(process.env.WALLET_PATH ?? "~/.config/solana/id.json");
  const connection = new Connection(RPC, "confirmed");
  const chain = new KickchainClientV2(connection, authority, new PublicKey(PROGRAM_ID));
  const uploader = makeUploader(process.env);
  const minter = makeCoreMinter(RPC, Array.from(authority.secretKey));
  const ledger = new MintLedger();

  console.log("RPC       :", RPC);
  console.log("Program   :", PROGRAM_ID);
  console.log("Authority :", authority.publicKey.toBase58());

  const report = await runMintPassOnce(
    {
      chain,
      uploader,
      minter,
      ledger,
      render: renderCardPng,
      fixtures: FIXTURES,
    },
    Object.keys(FIXTURES).map(Number),
    TRACKED_MARKETS
  );

  console.log(`\nMinted ${report.minted.length} asset(s):`);
  for (const { prediction, assetId } of report.minted) {
    console.log(`  prediction ${prediction} -> asset ${assetId}`);
    console.log(`    https://explorer.solana.com/address/${assetId}?cluster=devnet`);
  }
  if (report.minted.length === 0) {
    console.log("  (nothing to mint — all tracked predictions already in the ledger)");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
