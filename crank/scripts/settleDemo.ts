// Demo: settle France vs Spain (18237038) as a HOME win, then settle the user's prediction.
// Shows the pending sticker -> trophy loop.
//
// Run: WALLET_PATH=~/.config/solana/id.json \
//      KICKCHAIN_PROGRAM_ID=BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ \
//      npx tsx scripts/settleDemo.ts

import * as fs from "fs";
import * as os from "os";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { loadConfig } from "../src/config";
import { KickchainClient } from "../src/chain/kickchainClient";

function loadWallet(p: string): Keypair {
  const path = p.startsWith("~") ? p.replace("~", os.homedir()) : p;
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(path, "utf8"))));
}

const FIXTURE = 18237038; // France vs Spain
const RESULT = 1; // 1=home win
const USER = new PublicKey("9BpsKaiMr1sVF8gPGAY64rDfyTPK4Vk27QppEtgYs7K2");

async function main() {
  const cfg = loadConfig(process.env);
  const wallet = loadWallet(cfg.walletPath);
  const connection = new Connection(cfg.rpcUrl, "confirmed");
  const chain = new KickchainClient(connection, wallet, new PublicKey(cfg.kickchainProgramId));

  console.log("Settling match", FIXTURE, "as result", RESULT, "(home win)…");
  await chain.settleMatch(FIXTURE, RESULT);

  const predPda = PublicKey.findProgramAddressSync(
    [Buffer.from("prediction"), USER.toBuffer(), chain.matchPda(FIXTURE).toBuffer()],
    new PublicKey(cfg.kickchainProgramId)
  )[0];
  console.log("Settling prediction", predPda.toBase58(), "…");
  await chain.settlePrediction(FIXTURE, predPda);

  const m = await chain.getMatch(FIXTURE);
  console.log("Match now:", { status: m.status, result: m.result });
  console.log("Done — check My stickers on the app.");
}

main().then(() => process.exit(0), (e) => { console.error("FATAL:", e); process.exit(1); });
