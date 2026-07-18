// Connects to the LIVE TxLINE devnet feed (guest JWT -> subscribe -> activate) and
// discovers the real World Cup fixtures + ids + odds. First real RealTxLineFeed run.
//
// Run: WALLET_PATH=~/.config/solana/id.json \
//      KICKCHAIN_PROGRAM_ID=BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ \
//      npx tsx scripts/discoverFixtures.ts

import * as fs from "fs";
import * as os from "os";
import { Connection, Keypair } from "@solana/web3.js";
import { loadConfig } from "../src/config";
import { RealTxLineFeed } from "../src/txline/client";

function loadWallet(p: string): Keypair {
  const path = p.startsWith("~") ? p.replace("~", os.homedir()) : p;
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(path, "utf8"))));
}

async function main() {
  const cfg = loadConfig(process.env);
  const wallet = loadWallet(cfg.walletPath);
  const connection = new Connection(cfg.rpcUrl, "confirmed");

  const feed = new RealTxLineFeed(cfg, wallet, connection);
  console.log("Connecting to TxLINE (guest JWT -> subscribe -> activate)…");
  await feed.connect();
  console.log("✅ Connected. API token acquired.\n");

  // /fixtures/snapshot with no params: current day + 30 days of permitted fixtures.
  try {
    const arr: any[] = await feed.raw("/fixtures/snapshot");
    console.log(`fixtures/snapshot: ${arr.length} fixtures in the next 30 days.\n`);
    const sorted = [...arr].sort((a, b) => (a.StartTime ?? 0) - (b.StartTime ?? 0));
    for (const f of sorted.slice(0, 40)) {
      const when = new Date((f.StartTime ?? 0) * 1000).toISOString().slice(0, 16).replace("T", " ");
      console.log(
        `  fixtureId=${f.FixtureId}  comp=${f.CompetitionId} ${f.Competition ?? ""}  ${f.Participant1} vs ${f.Participant2}  @ ${when}Z`
      );
    }
    // Inspect odds for the first World Cup (comp 72) fixture.
    const wc = sorted.find((f) => f.CompetitionId === 72);
    if (wc) {
      console.log(`\n=== odds for WC fixture ${wc.FixtureId} (${wc.Participant1} vs ${wc.Participant2}) ===`);
      const odds = await feed.getOdds(wc.FixtureId);
      console.log(`${odds.length} odds payloads. Sample PriceNames/Prices:`);
      for (const o of odds.slice(0, 6)) {
        console.log(`  type=${o.SuperOddsType} period=${(o as any).MarketPeriod} names=${JSON.stringify(o.PriceNames)} prices=${JSON.stringify(o.Prices)}`);
      }
      const { extractMatchOdds } = await import("../src/txline/normalizeOdds");
      console.log("extractMatchOdds ->", extractMatchOdds(odds));
      const scores = await feed.getScores(wc.FixtureId);
      console.log(`scores records: ${scores.length}`);
    }
  } catch (e: any) {
    console.log("fixtures/snapshot failed:", e?.response?.status, JSON.stringify(e?.response?.data)?.slice(0, 200));
  }
}

main().then(() => process.exit(0), (e) => { console.error("FATAL:", e?.response?.data ?? e); process.exit(1); });
