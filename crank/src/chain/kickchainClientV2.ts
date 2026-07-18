// Anchor-free v2 Kickchain client for the Node crank.
//
// Mirrors the app's solanaLib decode/encode approach (manual DataView + hand-built
// instructions from IDL discriminators) rather than @coral-xyz/anchor, because the
// 1.1.2-generated IDL is not reliably consumable by the anchor 0.32.x TS client.
// See crank/scripts/seedMarketsV2.ts for the same encoding used to post markets.

import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";

// ---- instruction discriminators (crank/idl/kickchain.json) ----
const INIT_MARKET_DISC = [33, 253, 15, 116, 89, 25, 127, 236];
const UPDATE_MARKET_ODDS_DISC = [217, 25, 36, 45, 79, 193, 171, 87];
const SETTLE_MARKET_DISC = [193, 153, 95, 216, 166, 6, 144, 217];
const SETTLE_PREDICTION_DISC = [201, 129, 177, 154, 16, 155, 48, 41];

// ---- account layout ----
// Market account disc [219,190,213,55,0,227,198,154]; Prediction disc
// [98,127,141,187,218,33,8,14]. Decoded positionally below (offsets after the
// 8-byte disc), so only the fixed Prediction size is needed for filtering.
const PREDICTION_SIZE = 94;

// ---- market_type values ----
export const MARKET_RESULT = 0;
export const MARKET_OVER_UNDER = 1;
export const MARKET_BTTS = 2;
export const MARKET_TEAM_2PLUS = 3;

// ---- market status values ----
export const STATUS_SCHEDULED = 0;
export const STATUS_LIVE = 1;
export const STATUS_FINAL = 2;

export interface MarketView {
  fixtureId: number;
  marketType: number;
  subjectId: number;
  line: number;
  kickoffTs: number;
  status: number;
  odds: [number, number, number];
  result: number;
  mintCount: number;
  address: PublicKey;
}

export interface PredictionView {
  address: PublicKey;
  user: PublicKey;
  market: PublicKey;
  fixtureId: number;
  marketType: number;
  pick: number;
  settled: boolean;
  won: boolean;
  oddsAtPick: number;
  rarity: number;
  edition: number;
}

function u64le(n: number): number[] {
  const o: number[] = [];
  let v = BigInt(n);
  for (let i = 0; i < 8; i++) {
    o.push(Number(v & 0xffn));
    v >>= 8n;
  }
  return o;
}
function i64le(n: number): number[] {
  // two's complement for the (non-negative in practice) kickoff timestamp
  let v = BigInt(n);
  if (v < 0n) v += 1n << 64n;
  return u64le(Number(v));
}
function u32le(n: number): number[] {
  return [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >> 24) & 0xff];
}
function u16le(n: number): number[] {
  return [n & 0xff, (n >> 8) & 0xff];
}
function u64seed(n: number): Buffer {
  const b = Buffer.alloc(8);
  let v = BigInt(n);
  for (let i = 0; i < 8; i++) {
    b[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return b;
}

export class KickchainClientV2 {
  constructor(
    private connection: Connection,
    private authority: Keypair,
    private programId: PublicKey
  ) {}

  configPda(): PublicKey {
    return PublicKey.findProgramAddressSync([Buffer.from("config")], this.programId)[0];
  }
  marketPda(fixtureId: number, marketType: number, subjectId: number): PublicKey {
    return PublicKey.findProgramAddressSync(
      [Buffer.from("market"), u64seed(fixtureId), Buffer.from([marketType]), u64seed(subjectId)],
      this.programId
    )[0];
  }

  private decodeMarket(address: PublicKey, data: Buffer): MarketView {
    const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
    return {
      fixtureId: Number(dv.getBigUint64(8, true)),
      marketType: dv.getUint8(16),
      subjectId: Number(dv.getBigUint64(17, true)),
      line: dv.getUint16(25, true),
      kickoffTs: Number(dv.getBigInt64(27, true)),
      status: dv.getUint8(35),
      odds: [dv.getUint32(36, true), dv.getUint32(40, true), dv.getUint32(44, true)],
      result: dv.getUint8(48),
      mintCount: dv.getUint32(49, true),
      address,
    };
  }

  private decodePrediction(address: PublicKey, data: Buffer): PredictionView {
    const dv = new DataView(data.buffer, data.byteOffset, data.byteLength);
    return {
      address,
      user: new PublicKey(data.subarray(8, 40)),
      market: new PublicKey(data.subarray(40, 72)),
      fixtureId: Number(dv.getBigUint64(72, true)),
      marketType: dv.getUint8(80),
      pick: dv.getUint8(81),
      settled: dv.getUint8(91) === 1,
      won: dv.getUint8(92) === 1,
      oddsAtPick: dv.getUint32(82, true),
      rarity: dv.getUint8(86),
      edition: dv.getUint32(87, true),
    };
  }

  async getMarket(
    fixtureId: number,
    marketType: number,
    subjectId: number
  ): Promise<MarketView | null> {
    const pda = this.marketPda(fixtureId, marketType, subjectId);
    const info = await this.connection.getAccountInfo(pda);
    if (!info) return null;
    return this.decodeMarket(pda, info.data);
  }

  // All predictions for a given market account. dataSize 94 is unique to
  // Prediction accounts; the memcmp on the `market` field (offset 40) pins it
  // to this exact market, so no discriminator filter is needed.
  async getMarketPredictions(market: PublicKey): Promise<PredictionView[]> {
    const accounts = await this.connection.getProgramAccounts(this.programId, {
      filters: [
        { dataSize: PREDICTION_SIZE },
        { memcmp: { offset: 40, bytes: market.toBase58() } },
      ],
    });
    return accounts.map((a) => this.decodePrediction(a.pubkey, a.account.data as Buffer));
  }

  private send(ix: TransactionInstruction): Promise<string> {
    return sendIx(this.connection, this.authority, ix);
  }

  initMarket(
    fixtureId: number,
    marketType: number,
    subjectId: number,
    line: number,
    kickoffTs: number,
    odds: [number, number, number]
  ): Promise<string> {
    const data = Buffer.from([
      ...INIT_MARKET_DISC,
      ...u64le(fixtureId),
      marketType & 0xff,
      ...u64le(subjectId),
      ...u16le(line),
      ...i64le(kickoffTs),
      ...u32le(odds[0]),
      ...u32le(odds[1]),
      ...u32le(odds[2]),
    ]);
    return this.send(
      new TransactionInstruction({
        programId: this.programId,
        keys: [
          { pubkey: this.configPda(), isSigner: false, isWritable: false },
          { pubkey: this.marketPda(fixtureId, marketType, subjectId), isSigner: false, isWritable: true },
          { pubkey: this.authority.publicKey, isSigner: true, isWritable: true },
          { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
        ],
        data,
      })
    );
  }

  updateMarketOdds(
    fixtureId: number,
    marketType: number,
    subjectId: number,
    status: number,
    odds: [number, number, number]
  ): Promise<string> {
    const data = Buffer.from([
      ...UPDATE_MARKET_ODDS_DISC,
      ...u64le(fixtureId),
      marketType & 0xff,
      ...u64le(subjectId),
      status & 0xff,
      ...u32le(odds[0]),
      ...u32le(odds[1]),
      ...u32le(odds[2]),
    ]);
    return this.send(
      new TransactionInstruction({
        programId: this.programId,
        keys: [
          { pubkey: this.configPda(), isSigner: false, isWritable: false },
          { pubkey: this.marketPda(fixtureId, marketType, subjectId), isSigner: false, isWritable: true },
          { pubkey: this.authority.publicKey, isSigner: true, isWritable: false },
        ],
        data,
      })
    );
  }

  settleMarket(
    fixtureId: number,
    marketType: number,
    subjectId: number,
    resultIndex: number
  ): Promise<string> {
    const data = Buffer.from([
      ...SETTLE_MARKET_DISC,
      ...u64le(fixtureId),
      marketType & 0xff,
      ...u64le(subjectId),
      resultIndex & 0xff,
    ]);
    return this.send(
      new TransactionInstruction({
        programId: this.programId,
        keys: [
          { pubkey: this.configPda(), isSigner: false, isWritable: false },
          { pubkey: this.marketPda(fixtureId, marketType, subjectId), isSigner: false, isWritable: true },
          { pubkey: this.authority.publicKey, isSigner: true, isWritable: false },
        ],
        data,
      })
    );
  }

  settlePrediction(
    fixtureId: number,
    marketType: number,
    subjectId: number,
    prediction: PublicKey
  ): Promise<string> {
    const data = Buffer.from([
      ...SETTLE_PREDICTION_DISC,
      ...u64le(fixtureId),
      marketType & 0xff,
      ...u64le(subjectId),
    ]);
    return this.send(
      new TransactionInstruction({
        programId: this.programId,
        keys: [
          { pubkey: this.marketPda(fixtureId, marketType, subjectId), isSigner: false, isWritable: false },
          { pubkey: prediction, isSigner: false, isWritable: true },
          { pubkey: this.authority.publicKey, isSigner: true, isWritable: false },
        ],
        data,
      })
    );
  }
}

async function sendIx(
  connection: Connection,
  authority: Keypair,
  ix: TransactionInstruction
): Promise<string> {
  const tx = new Transaction().add(ix);
  tx.feePayer = authority.publicKey;
  tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
  tx.sign(authority);
  const sig = await connection.sendRawTransaction(tx.serialize());
  await connection.confirmTransaction(sig, "confirmed");
  return sig;
}
