// Live end-to-end proof against the DEPLOYED devnet Kickchain program, using MockTxLineFeed
// (decoupled from live-match timing). Initializes Config, posts odds on-chain, settles the
// match, and reads the Match PDA back.
//
// Run: WALLET_PATH=~/.config/solana/id.json \
//      KICKCHAIN_PROGRAM_ID=BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ \
//      npx tsx scripts/devnetSmoke.ts

import * as fs from "fs";
import * as os from "os";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { loadConfig } from "../src/config";
import { KickchainClient } from "../src/chain/kickchainClient";
import { MockTxLineFeed } from "../src/txline/client";
import { runCrankOnce } from "../src/crank";

function loadWallet(p: string): Keypair {
  const path = p.startsWith("~") ? p.replace("~", os.homedir()) : p;
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(path, "utf8"))));
}

async function main() {
  const cfg = loadConfig(process.env);
  const wallet = loadWallet(cfg.walletPath);
  const connection = new Connection(cfg.rpcUrl, "confirmed");
  const chain = new KickchainClient(connection, wallet, new PublicKey(cfg.kickchainProgramId));

  console.log("RPC       :", cfg.rpcUrl);
  console.log("Program   :", cfg.kickchainProgramId);
  console.log("Authority :", wallet.publicKey.toBase58());
  console.log("Balance   :", (await connection.getBalance(wallet.publicKey)) / 1e9, "SOL");

  console.log("Config    :", await chain.initializeConfig());

  const FIXTURE = 900001; // synthetic demo fixture
  const feed = new MockTxLineFeed({
    fixtures: [],
    odds: {
      [FIXTURE]: [
        { FixtureId: FIXTURE, Ts: Date.now(), SuperOddsType: "1X2", MarketPeriod: "FT", PriceNames: ["1", "X", "2"], Prices: [2100, 3300, 3400] },
      ],
    },
    scores: {
      [FIXTURE]: [
        { action: "game_finalised", statusId: 100, ts: Date.now(), participant1IsHome: true, participant1Goals: 2, participant2Goals: 1 },
      ],
    },
  });

  const report = await runCrankOnce({ feed, chain, fixtureIds: [FIXTURE] });
  console.log("crank report:", report);

  const m = await chain.getMatch(FIXTURE);
  console.log("On-chain Match PDA:", chain.matchPda(FIXTURE).toBase58());
  console.log("  fixtureId :", m.fixtureId.toString());
  console.log("  status    :", m.status, "(2=final)");
  console.log("  odds      :", m.oddsHome, m.oddsDraw, m.oddsAway);
  console.log("  result    :", m.result, "(1=home win — participant1 home, 2-1)");
}

main().then(
  () => process.exit(0),
  (e) => { console.error("FATAL:", e); process.exit(1); }
);
