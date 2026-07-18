import {
  PublicKey,
  Transaction,
  TransactionInstruction,
  SystemProgram,
} from "@solana/web3.js";
import { getConnection, KICKCHAIN_PROGRAM_ID } from "./connection";
import { KickchainReader } from "./reader";

// submit_prediction discriminator (unchanged in v2).
const SUBMIT_PREDICTION_DISC = [193, 113, 41, 36, 160, 60, 247, 55];

function u64le(n: number): number[] {
  const out: number[] = [];
  let v = BigInt(n);
  for (let i = 0; i < 8; i++) {
    out.push(Number(v & 0xffn));
    v >>= 8n;
  }
  return out;
}

/**
 * Build an unsigned submit_prediction transaction (anchor-free, Hermes-safe).
 * Args: fixture_id (u64), market_type (u8), subject_id (u64), pick (u8: selection index).
 */
export async function buildSubmitPredictionTx(
  user: PublicKey,
  fixtureId: number,
  marketType: number,
  subjectId: number,
  pick: number
): Promise<Transaction> {
  const connection = getConnection();
  const reader = new KickchainReader(connection as any);
  const market = reader.marketPda(fixtureId, marketType, subjectId);
  const prediction = reader.predictionPda(user, market);

  const data = Buffer.from([
    ...SUBMIT_PREDICTION_DISC,
    ...u64le(fixtureId),
    marketType & 0xff,
    ...u64le(subjectId),
    pick & 0xff,
  ]);

  const ix = new TransactionInstruction({
    programId: KICKCHAIN_PROGRAM_ID,
    keys: [
      { pubkey: market, isSigner: false, isWritable: true },
      { pubkey: prediction, isSigner: false, isWritable: true },
      { pubkey: user, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });

  const tx = new Transaction().add(ix);
  tx.feePayer = user;
  tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
  return tx;
}
