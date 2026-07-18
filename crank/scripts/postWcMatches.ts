// Post the real upcoming World Cup (competition 72) fixtures on-chain with live TxLINE odds.
// init_match (scheduled) + update_match_odds. Prints the on-chain state + a fixtureMap snippet.
//
// Run: WALLET_PATH=~/.config/solana/id.json \
//      KICKCHAIN_PROGRAM_ID=BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ \
//      npx tsx scripts/postWcMatches.ts

import * as fs from "fs";
import * as os from "os";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { loadConfig } from "../src/config";
import { RealTxLineFeed } from "../src/txline/client";
import { KickchainClient } from "../src/chain/kickchainClient";
import { extractMatchOdds } from "../src/txline/normalizeOdds";

function loadWallet(p: string): Keypair {
  const path = p.startsWith("~") ? p.replace("~", os.homedir()) : p;
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(path, "utf8"))));
}

async function main() {
  const cfg = loadConfig(process.env);
  const wallet = loadWallet(cfg.walletPath);
  const connection = new Connection(cfg.rpcUrl, "confirmed");
  const chain = new KickchainClient(connection, wallet, new PublicKey(cfg.kickchainProgramId));

  const feed = new RealTxLineFeed(cfg, wallet, connection);
  await feed.connect();
  console.log("✅ TxLINE connected.\n");

  const all: any[] = await feed.raw("/fixtures/snapshot");
  const wc = all.filter((f) => f.CompetitionId === 72 && f.GameState === 1);
  console.log(`World Cup scheduled fixtures: ${wc.length}\n`);

  const mapEntries: string[] = [];
  for (const f of wc) {
    const odds = extractMatchOdds(await feed.getOdds(f.FixtureId), f.Participant1IsHome);
    if (!odds) {
      console.log(`  ${f.Participant1} vs ${f.Participant2} (${f.FixtureId}): no 1X2 odds yet, skipping`);
      continue;
    }
    const kickoffTs = Math.floor(f.StartTime / 1000); // StartTime is ms
    const existing = await chain.getMatch(f.FixtureId);
    if (!existing) await chain.initMatch(f.FixtureId, kickoffTs, odds);
    await chain.updateMatchOdds(f.FixtureId, 1, odds);

    const m = await chain.getMatch(f.FixtureId);
    console.log(
      `  ✅ ${f.Participant1} vs ${f.Participant2}  fixtureId=${f.FixtureId}  ` +
        `odds ${odds.home / 1000}/${odds.draw / 1000}/${odds.away / 1000}  ` +
        `status=${m.status}  PDA=${chain.matchPda(f.FixtureId).toBase58()}`
    );
    mapEntries.push(
      `  // ${f.Participant1} vs ${f.Participant2}\n  { matchId: "TODO-app-match-id", fixtureId: ${f.FixtureId} },`
    );
  }

  console.log("\n=== fixtureMap.ts TRACKED entries (fill in matchId from the app dataset) ===");
  console.log(mapEntries.join("\n"));
}

main().then(() => process.exit(0), (e) => { console.error("FATAL:", e?.response?.data ?? e); process.exit(1); });
