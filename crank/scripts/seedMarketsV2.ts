// Seed v2 markets (1X2 + Over/Under 2.5 + BTTS) for the tracked WC fixtures, on devnet.
// Anchor-free: builds init_market instructions manually. Markets start status=0 (scheduled),
// so predictions are allowed. Idempotent (skips markets that already exist).
//
// Run: npx tsx scripts/seedMarketsV2.ts   (uses ~/.config/solana/id.json = Config admin)

import * as fs from "fs";
import * as os from "os";
import {
  Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction,
} from "@solana/web3.js";

const RPC = "https://api.devnet.solana.com";
const PROGRAM = new PublicKey("BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ");
const INIT_MARKET_DISC = [33, 253, 15, 116, 89, 25, 127, 236];

function u64le(n: number): number[] {
  const o: number[] = []; let v = BigInt(n);
  for (let i = 0; i < 8; i++) { o.push(Number(v & 0xffn)); v >>= 8n; }
  return o;
}
function u32le(n: number): number[] {
  return [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >> 24) & 0xff];
}
function u16le(n: number): number[] { return [n & 0xff, (n >> 8) & 0xff]; }
function u64seed(n: number): Buffer {
  const b = Buffer.alloc(8); let v = BigInt(n);
  for (let i = 0; i < 8; i++) { b[i] = Number(v & 0xffn); v >>= 8n; }
  return b;
}
const configPda = () => PublicKey.findProgramAddressSync([Buffer.from("config")], PROGRAM)[0];
const marketPda = (fx: number, mt: number, sub: number) =>
  PublicKey.findProgramAddressSync([Buffer.from("market"), u64seed(fx), Buffer.from([mt]), u64seed(sub)], PROGRAM)[0];

type Mkt = { fixtureId: number; marketType: number; subjectId: number; line: number; kickoffTs: number; odds: [number, number, number] };

const MARKETS: Mkt[] = [
  // France v Spain
  { fixtureId: 18237038, marketType: 0, subjectId: 0, line: 0, kickoffTs: 1784055600, odds: [2421, 3420, 3395] },
  { fixtureId: 18237038, marketType: 1, subjectId: 0, line: 25, kickoffTs: 1784055600, odds: [1900, 1900, 0] },
  { fixtureId: 18237038, marketType: 2, subjectId: 0, line: 0, kickoffTs: 1784055600, odds: [1800, 1950, 0] },
  // England v Argentina
  { fixtureId: 18241006, marketType: 0, subjectId: 0, line: 0, kickoffTs: 1784120000, odds: [2724, 3127, 3194] },
  { fixtureId: 18241006, marketType: 1, subjectId: 0, line: 25, kickoffTs: 1784120000, odds: [1950, 1850, 0] },
  { fixtureId: 18241006, marketType: 2, subjectId: 0, line: 0, kickoffTs: 1784120000, odds: [1750, 2000, 0] },
];

function initMarketIx(admin: PublicKey, m: Mkt): TransactionInstruction {
  const data = Buffer.from([
    ...INIT_MARKET_DISC,
    ...u64le(m.fixtureId), m.marketType & 0xff, ...u64le(m.subjectId),
    ...u16le(m.line), ...u64le(m.kickoffTs),
    ...u32le(m.odds[0]), ...u32le(m.odds[1]), ...u32le(m.odds[2]),
  ]);
  return new TransactionInstruction({
    programId: PROGRAM,
    keys: [
      { pubkey: configPda(), isSigner: false, isWritable: false },
      { pubkey: marketPda(m.fixtureId, m.marketType, m.subjectId), isSigner: false, isWritable: true },
      { pubkey: admin, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
}

async function main() {
  const admin = Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(fs.readFileSync(os.homedir() + "/.config/solana/id.json", "utf8")))
  );
  const conn = new Connection(RPC, "confirmed");
  console.log("Admin:", admin.publicKey.toBase58());

  for (const m of MARKETS) {
    const pda = marketPda(m.fixtureId, m.marketType, m.subjectId);
    if (await conn.getAccountInfo(pda)) {
      console.log(`  exists: fx=${m.fixtureId} type=${m.marketType} -> ${pda.toBase58()}`);
      continue;
    }
    const tx = new Transaction().add(initMarketIx(admin.publicKey, m));
    tx.feePayer = admin.publicKey;
    tx.recentBlockhash = (await conn.getLatestBlockhash()).blockhash;
    tx.sign(admin);
    const sig = await conn.sendRawTransaction(tx.serialize());
    await conn.confirmTransaction(sig, "confirmed");
    console.log(`  seeded: fx=${m.fixtureId} type=${m.marketType} line=${m.line} odds=${m.odds} -> ${pda.toBase58()}`);
  }
  console.log("done.");
}

main().then(() => process.exit(0), (e) => { console.error("FATAL:", e); process.exit(1); });
