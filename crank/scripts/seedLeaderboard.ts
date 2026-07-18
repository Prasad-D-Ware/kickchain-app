// Populate the leaderboard with several demo users on DEVNET.
// For each demo entry: init a dedicated "past" result market, have the user
// sign a winning prediction, settle the market to that result, settle the
// prediction (won=true). Leaderboard = rarity-weighted settled wins.
//
// Uses dedicated fixture ids (900901+) so it never touches the live demo
// fixtures. Idempotent-ish: skips a market/prediction that already exists.
//
// Run: npx tsx scripts/seedLeaderboard.ts   (authority = ~/.config/solana/id.json)

import * as fs from "fs";
import * as os from "os";
import {
  Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction,
} from "@solana/web3.js";

const RPC = "https://api.devnet.solana.com";
const PROGRAM = new PublicKey("BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ");
const INIT_MARKET = [33, 253, 15, 116, 89, 25, 127, 236];
const SUBMIT = [193, 113, 41, 36, 160, 60, 247, 55];
const SETTLE_MARKET = [193, 153, 95, 216, 166, 6, 144, 217];
const SETTLE_PRED = [201, 129, 177, 154, 16, 155, 48, 41];

function u64le(n: number) { const o: number[] = []; let v = BigInt(n); for (let i = 0; i < 8; i++) { o.push(Number(v & 0xffn)); v >>= 8n; } return o; }
function u32le(n: number) { return [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >> 24) & 0xff]; }
function u16le(n: number) { return [n & 0xff, (n >> 8) & 0xff]; }
function seed(n: number) { const b = Buffer.alloc(8); let v = BigInt(n); for (let i = 0; i < 8; i++) { b[i] = Number(v & 0xffn); v >>= 8n; } return b; }
const configPda = () => PublicKey.findProgramAddressSync([Buffer.from("config")], PROGRAM)[0];
const marketPda = (fx: number) => PublicKey.findProgramAddressSync([Buffer.from("market"), seed(fx), Buffer.from([0]), seed(0)], PROGRAM)[0];
const predPda = (user: PublicKey, market: PublicKey) => PublicKey.findProgramAddressSync([Buffer.from("prediction"), user.toBuffer(), market.toBuffer()], PROGRAM)[0];

// Each demo pick: a fixture id, the winning pick, and the odds for that pick
// (which sets rarity: <2000 common, <3500 rare, <7000 epic, else legendary).
type Pick = { fx: number; pick: number; odds: number };
type DemoUser = { name: string; picks: Pick[] };

// Fresh fixture-id base each run so re-runs never collide with already-settled
// markets from a prior partial run.
const BASE = 900901 + Math.floor(Math.random() * 90000);
const USERS: DemoUser[] = [
  { name: "alice", picks: [{ fx: BASE + 1, pick: 0, odds: 7600 }, { fx: BASE + 2, pick: 0, odds: 4200 }, { fx: BASE + 3, pick: 0, odds: 2600 }] }, // 5+3+2 = 10
  { name: "bruno", picks: [{ fx: BASE + 4, pick: 0, odds: 8100 }, { fx: BASE + 5, pick: 0, odds: 3100 }] },                                        // 5+2 = 7
  { name: "carla", picks: [{ fx: BASE + 6, pick: 0, odds: 5200 }, { fx: BASE + 7, pick: 0, odds: 2900 }] },                                        // 3+2 = 5
  { name: "diego", picks: [{ fx: BASE + 8, pick: 0, odds: 3900 }] },                                                                                // 3
  { name: "erika", picks: [{ fx: BASE + 9, pick: 0, odds: 2300 }] },                                                                                // 2
];

function oddsArray(pick: number, o: number): [number, number, number] {
  const a: [number, number, number] = [1500, 1500, 1500];
  a[pick] = o;
  return a;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function send(conn: Connection, payer: Keypair, ix: TransactionInstruction, signers: Keypair[] = []) {
  const tx = new Transaction().add(ix);
  tx.feePayer = payer.publicKey;
  tx.recentBlockhash = (await conn.getLatestBlockhash()).blockhash;
  tx.sign(payer, ...signers);
  const sig = await conn.sendRawTransaction(tx.serialize());
  await conn.confirmTransaction(sig, "confirmed");
  await sleep(600); // throttle to avoid public-RPC 429s
  return sig;
}
// like send, but tolerate program errors from already-applied steps (re-runs)
async function trySend(conn: Connection, payer: Keypair, ix: TransactionInstruction, signers: Keypair[] = []) {
  try { await send(conn, payer, ix, signers); } catch (e: any) { await sleep(400); }
}

async function main() {
  const admin = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(os.homedir() + "/.config/solana/id.json", "utf8"))));
  const conn = new Connection(RPC, "confirmed");
  const KO = Math.floor(Date.now() / 1000) - 3600; // kickoff in the past; status still 0 (scheduled) after init
  console.log("Admin:", admin.publicKey.toBase58());

  for (const u of USERS) {
    const kp = Keypair.generate();
    // fund the demo user for prediction rent + fees
    await send(conn, admin, SystemProgram.transfer({ fromPubkey: admin.publicKey, toPubkey: kp.publicKey, lamports: 0.02 * 1e9 }));
    console.log(`\n${u.name}  ${kp.publicKey.toBase58()}`);

    for (const p of u.picks) {
      const market = marketPda(p.fx);
      const odds = oddsArray(p.pick, p.odds);
      // 1) init market (admin)
      if (!(await conn.getAccountInfo(market))) {
        await send(conn, admin, new TransactionInstruction({
          programId: PROGRAM,
          keys: [
            { pubkey: configPda(), isSigner: false, isWritable: false },
            { pubkey: market, isSigner: false, isWritable: true },
            { pubkey: admin.publicKey, isSigner: true, isWritable: true },
            { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
          ],
          data: Buffer.from([...INIT_MARKET, ...u64le(p.fx), 0, ...u64le(0), ...u16le(0), ...u64le(KO), ...u32le(odds[0]), ...u32le(odds[1]), ...u32le(odds[2])]),
        }));
      }
      // 2) user submits winning prediction (user signs + pays)
      const pred = predPda(kp.publicKey, market);
      if (!(await conn.getAccountInfo(pred))) {
        await send(conn, kp, new TransactionInstruction({
          programId: PROGRAM,
          keys: [
            { pubkey: market, isSigner: false, isWritable: true },
            { pubkey: pred, isSigner: false, isWritable: true },
            { pubkey: kp.publicKey, isSigner: true, isWritable: true },
            { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
          ],
          data: Buffer.from([...SUBMIT, ...u64le(p.fx), 0, ...u64le(0), p.pick]),
        }), []);
      }
      // 3) settle market to the winning result (admin)
      await send(conn, admin, new TransactionInstruction({
        programId: PROGRAM,
        keys: [
          { pubkey: configPda(), isSigner: false, isWritable: false },
          { pubkey: market, isSigner: false, isWritable: true },
          { pubkey: admin.publicKey, isSigner: true, isWritable: false },
        ],
        data: Buffer.from([...SETTLE_MARKET, ...u64le(p.fx), 0, ...u64le(0), p.pick]),
      }));
      // 4) settle prediction -> won (admin as caller)
      await send(conn, admin, new TransactionInstruction({
        programId: PROGRAM,
        keys: [
          { pubkey: market, isSigner: false, isWritable: false },
          { pubkey: pred, isSigner: false, isWritable: true },
          { pubkey: admin.publicKey, isSigner: true, isWritable: false },
        ],
        data: Buffer.from([...SETTLE_PRED, ...u64le(p.fx), 0, ...u64le(0)]),
      }));
      console.log(`  fx=${p.fx} pick=${p.pick} odds=${p.odds} -> won`);
    }
  }
  console.log("\ndone. Leaderboard populated with", USERS.length, "demo users.");
}

main().then(() => process.exit(0), (e) => { console.error("FATAL:", e); process.exit(1); });
