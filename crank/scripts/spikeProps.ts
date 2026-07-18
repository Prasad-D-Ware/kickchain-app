// SPIKE: does the TxLINE free tier expose player-prop odds + per-player goal stats?
// Probes a WC fixture's odds market types and the scores payload structure.
//
// Run: WALLET_PATH=~/.config/solana/id.json \
//      KICKCHAIN_PROGRAM_ID=BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ \
//      npx tsx scripts/spikeProps.ts

import * as fs from "fs";
import * as os from "os";
import { Connection, Keypair } from "@solana/web3.js";
import { loadConfig } from "../src/config";
import { RealTxLineFeed } from "../src/txline/client";

function loadWallet(p: string): Keypair {
  const path = p.startsWith("~") ? p.replace("~", os.homedir()) : p;
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(path, "utf8"))));
}

const FIXTURES = [18241006, 18237038]; // England v Argentina (scheduled), France v Spain

async function main() {
  const cfg = loadConfig(process.env);
  const wallet = loadWallet(cfg.walletPath);
  const connection = new Connection(cfg.rpcUrl, "confirmed");
  const feed = new RealTxLineFeed(cfg, wallet, connection);
  await feed.connect();
  console.log("✅ TxLINE connected.\n");

  for (const fid of FIXTURES) {
    console.log(`\n================= FIXTURE ${fid} =================`);

    // ---- ODDS: what market types exist? ----
    try {
      const odds: any[] = await feed.getOdds(fid);
      const byType = new Map<string, { count: number; sampleNames: string[]; period: any }>();
      for (const o of odds) {
        const key = o.SuperOddsType ?? "?";
        if (!byType.has(key)) byType.set(key, { count: 0, sampleNames: o.PriceNames, period: o.MarketPeriod });
        byType.get(key)!.count++;
      }
      console.log(`ODDS market types (${odds.length} payloads):`);
      for (const [type, v] of byType) {
        console.log(`  ${type}  x${v.count}  period=${JSON.stringify(v.period)}  names=${JSON.stringify(v.sampleNames)}`);
      }
      // flag anything that looks player/scorer related
      const scorerish = [...byType.keys()].filter((t) => /score|player|goalscorer|anytime|first|last|assist|motm/i.test(t));
      console.log(`  >> scorer/player-ish market types: ${scorerish.length ? scorerish.join(", ") : "NONE FOUND"}`);
    } catch (e: any) {
      console.log("  odds error:", e?.response?.status, JSON.stringify(e?.response?.data)?.slice(0, 160));
    }

    // ---- SCORES: is there per-player goal data? ----
    try {
      const raw: any[] = await feed.raw(`/scores/snapshot/${fid}`);
      console.log(`\nSCORES snapshot: ${raw.length} records. First record keys:`);
      if (raw[0]) {
        console.log("  keys:", Object.keys(raw[0]).join(", "));
        console.log("  full first record:", JSON.stringify(raw[0], null, 1).slice(0, 1400));
      }
      // hunt for player-level structures
      const hay = JSON.stringify(raw).toLowerCase();
      console.log(`  mentions 'player': ${hay.includes("player")}, 'scorer': ${hay.includes("scorer")}, 'goalscorer': ${hay.includes("goalscorer")}, per-player stats key?`);
    } catch (e: any) {
      console.log("  scores error:", e?.response?.status, JSON.stringify(e?.response?.data)?.slice(0, 160));
    }
  }
}

main().then(() => process.exit(0), (e) => { console.error("FATAL:", e?.response?.data ?? e); process.exit(1); });
