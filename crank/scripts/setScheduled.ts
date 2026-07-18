// Set the tracked WC matches to status 0 (scheduled) so submit_prediction is allowed.
// (They were posted as status 1/live; predictions require scheduled.)
//
// Run: WALLET_PATH=~/.config/solana/id.json \
//      KICKCHAIN_PROGRAM_ID=BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ \
//      npx tsx scripts/setScheduled.ts

import * as fs from "fs";
import * as os from "os";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { loadConfig } from "../src/config";
import { KickchainClient } from "../src/chain/kickchainClient";

function loadWallet(p: string): Keypair {
  const path = p.startsWith("~") ? p.replace("~", os.homedir()) : p;
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(path, "utf8"))));
}

async function main() {
  const cfg = loadConfig(process.env);
  const wallet = loadWallet(cfg.walletPath);
  const connection = new Connection(cfg.rpcUrl, "confirmed");
  const chain = new KickchainClient(connection, wallet, new PublicKey(cfg.kickchainProgramId));

  for (const fid of [18237038, 18241006]) {
    const m = await chain.getMatch(fid);
    if (!m) {
      console.log(fid, "not found");
      continue;
    }
    await chain.updateMatchOdds(fid, 0, { home: m.oddsHome, draw: m.oddsDraw, away: m.oddsAway });
    const after = await chain.getMatch(fid);
    console.log(fid, "-> status", after.status, "odds", after.oddsHome, after.oddsDraw, after.oddsAway);
  }
}

main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
