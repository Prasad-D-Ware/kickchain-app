// Settle v2 markets (and all predictions on them) for a fixture, on devnet.
// Anchor-free. Two modes:
//
//   npx tsx scripts/settleMarketsV2.ts <fixtureId> <homeGoals> <awayGoals>
//     -> derives each market's result from the score and settles result/OU/BTTS,
//        then settles every prediction on those markets.
//
// Uses ~/.config/solana/id.json (the Config admin / crank authority).

import * as fs from "fs";
import * as os from "os";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { KickchainClientV2 } from "../src/chain/kickchainClientV2";
import { marketResultIndex } from "../src/settle/marketResult";

const RPC = "https://api.devnet.solana.com";
const PROGRAM = new PublicKey("BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ");
const TRACKED = [
  { marketType: 0, subjectId: 0 }, // result (1X2)
  { marketType: 1, subjectId: 0 }, // over/under 2.5
  { marketType: 2, subjectId: 0 }, // BTTS
];

async function main() {
  const [fixtureArg, homeArg, awayArg] = process.argv.slice(2);
  const fixtureId = Number(fixtureArg);
  const score = { homeGoals: Number(homeArg), awayGoals: Number(awayArg) };
  if (!fixtureId || Number.isNaN(score.homeGoals) || Number.isNaN(score.awayGoals)) {
    console.error("usage: tsx scripts/settleMarketsV2.ts <fixtureId> <homeGoals> <awayGoals>");
    process.exit(1);
  }

  const admin = Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(fs.readFileSync(os.homedir() + "/.config/solana/id.json", "utf8")))
  );
  const conn = new Connection(RPC, "confirmed");
  const client = new KickchainClientV2(conn, admin, PROGRAM);
  console.log(`Admin: ${admin.publicKey.toBase58()}`);
  console.log(`Settling fixture ${fixtureId} final score ${score.homeGoals}-${score.awayGoals}`);

  for (const { marketType, subjectId } of TRACKED) {
    const market = await client.getMarket(fixtureId, marketType, subjectId);
    if (!market) {
      console.log(`  skip type=${marketType}: no market on-chain`);
      continue;
    }

    if (market.status !== 2) {
      const resultIndex = marketResultIndex(marketType, market.line, subjectId, score);
      const sig = await client.settleMarket(fixtureId, marketType, subjectId, resultIndex);
      console.log(`  settled market type=${marketType} result=${resultIndex} (${sig.slice(0, 8)}…)`);
    } else {
      console.log(`  market type=${marketType} already final (result=${market.result})`);
    }

    const predictions = await client.getMarketPredictions(market.address);
    let settled = 0;
    for (const p of predictions) {
      if (p.settled) continue;
      await client.settlePrediction(fixtureId, marketType, subjectId, p.address);
      settled += 1;
    }
    console.log(`  settled ${settled}/${predictions.length} predictions for type=${marketType}`);
  }
  console.log("done.");
}

main().then(() => process.exit(0), (e) => { console.error("FATAL:", e); process.exit(1); });
