// Seed the two upcoming WC fixtures (Final + 3rd place) with REAL TxLINE 1X2 odds
// (discovered live from the feed) + Over/Under 2.5 + BTTS markets, on devnet.
// Anchor-free; idempotent (skips markets that already exist).
//
// Run: npx tsx scripts/seedUpcoming.ts   (uses ~/.config/solana/id.json = Config admin)

import * as fs from "fs";
import * as os from "os";
import {
  Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction,
} from "@solana/web3.js";

const RPC = "https://api.devnet.solana.com";
const PROGRAM = new PublicKey("BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ");
const INIT_MARKET_DISC = [33, 253, 15, 116, 89, 25, 127, 236];

function u64le(n: number): number[] { const o: number[] = []; let v = BigInt(n); for (let i = 0; i < 8; i++) { o.push(Number(v & 0xffn)); v >>= 8n; } return o; }
function u32le(n: number): number[] { return [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >> 24) & 0xff]; }
function u16le(n: number): number[] { return [n & 0xff, (n >> 8) & 0xff]; }
function u64seed(n: number): Buffer { const b = Buffer.alloc(8); let v = BigInt(n); for (let i = 0; i < 8; i++) { b[i] = Number(v & 0xffn); v >>= 8n; } return b; }
const configPda = () => PublicKey.findProgramAddressSync([Buffer.from("config")], PROGRAM)[0];
const marketPda = (fx: number, mt: number, sub: number) =>
  PublicKey.findProgramAddressSync([Buffer.from("market"), u64seed(fx), Buffer.from([mt]), u64seed(sub)], PROGRAM)[0];

type Mkt = { fixtureId: number; marketType: number; subjectId: number; line: number; kickoffTs: number; odds: [number, number, number] };

// Kickoff a couple days out so markets stay scheduled (predictions allowed).
const KO = Math.floor(Date.now() / 1000) + 2 * 86400;

const MARKETS: Mkt[] = [
  // Final — Spain vs Argentina (18257739). Real TxLINE 1X2: 2358 / 3194 / 3804.
  { fixtureId: 18257739, marketType: 0, subjectId: 0, line: 0, kickoffTs: KO, odds: [2358, 3194, 3804] },
  { fixtureId: 18257739, marketType: 1, subjectId: 0, line: 25, kickoffTs: KO, odds: [1900, 1900, 0] },
  { fixtureId: 18257739, marketType: 2, subjectId: 0, line: 0, kickoffTs: KO, odds: [1850, 1900, 0] },
  // 3rd place — France vs England (18257865). Real TxLINE 1X2: 1932 / 4271 / 4027.
  { fixtureId: 18257865, marketType: 0, subjectId: 0, line: 0, kickoffTs: KO, odds: [1932, 4271, 4027] },
  { fixtureId: 18257865, marketType: 1, subjectId: 0, line: 25, kickoffTs: KO, odds: [1950, 1850, 0] },
  { fixtureId: 18257865, marketType: 2, subjectId: 0, line: 0, kickoffTs: KO, odds: [1800, 1950, 0] },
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
      console.log(`  exists: fx=${m.fixtureId} type=${m.marketType}`);
      continue;
    }
    const tx = new Transaction().add(initMarketIx(admin.publicKey, m));
    tx.feePayer = admin.publicKey;
    tx.recentBlockhash = (await conn.getLatestBlockhash()).blockhash;
    tx.sign(admin);
    const sig = await conn.sendRawTransaction(tx.serialize());
    await conn.confirmTransaction(sig, "confirmed");
    console.log(`  seeded: fx=${m.fixtureId} type=${m.marketType} odds=${m.odds} -> ${pda.toBase58()}`);
  }
  console.log("done.");
}

main().then(() => process.exit(0), (e) => { console.error("FATAL:", e); process.exit(1); });
