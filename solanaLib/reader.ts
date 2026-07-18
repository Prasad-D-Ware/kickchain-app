import { Connection, PublicKey } from "@solana/web3.js";
import { KICKCHAIN_PROGRAM_ID, getConnection } from "./connection";

// Manual borsh decode (anchor's coder is not Hermes-safe on React Native).
function u64seed(n: number): Buffer {
  const b = Buffer.alloc(8);
  let v = BigInt(n);
  for (let i = 0; i < 8; i++) {
    b[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  return b;
}
function dvOf(data: Uint8Array): DataView {
  const u8 = Uint8Array.from(data);
  return new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
}
function u64(dv: DataView, off: number): number {
  return dv.getUint32(off, true) + dv.getUint32(off + 4, true) * 4294967296;
}

// Market types
export const MARKET_RESULT = 0; // 1X2
export const MARKET_OVER_UNDER = 1;
export const MARKET_BTTS = 2;
export const MARKET_TEAM_2PLUS = 3;

export interface MarketView {
  fixtureId: number;
  marketType: number;
  subjectId: number;
  line: number;
  status: number; // 0 scheduled, 1 live, 2 final
  odds: [number, number, number];
  result: number; // winning selection index, 255 unset
}
export interface PredictionView {
  user: string;
  market: string;
  fixtureId: number;
  marketType: number;
  pick: number; // selection index
  oddsAtPick: number;
  rarity: number; // 0 common .. 3 legendary
  edition: number;
  settled: boolean;
  won: boolean;
}

// Market layout after 8-byte discriminator:
//  fixture_id u64@8, market_type u8@16, subject_id u64@17, line u16@25,
//  kickoff_ts i64@27, status u8@35, odds[3] u32@36, result u8@48, mint_count u32@49, bump u8@53
function decodeMarket(data: Uint8Array): MarketView {
  const dv = dvOf(data);
  return {
    fixtureId: u64(dv, 8),
    marketType: dv.getUint8(16),
    subjectId: u64(dv, 17),
    line: dv.getUint16(25, true),
    status: dv.getUint8(35),
    odds: [dv.getUint32(36, true), dv.getUint32(40, true), dv.getUint32(44, true)],
    result: dv.getUint8(48),
  };
}

// Prediction layout after 8-byte discriminator (dataSize 94):
//  user@8(32), market@40(32), fixture_id u64@72, market_type u8@80, pick u8@81,
//  odds_at_pick u32@82, rarity u8@86, edition u32@87, settled bool@91, won bool@92, bump u8@93
const PREDICTION_SIZE = 94;
function decodePrediction(data: Uint8Array): PredictionView {
  const dv = dvOf(data);
  return {
    user: new PublicKey(data.slice(8, 40)).toBase58(),
    market: new PublicKey(data.slice(40, 72)).toBase58(),
    fixtureId: u64(dv, 72),
    marketType: dv.getUint8(80),
    pick: dv.getUint8(81),
    oddsAtPick: dv.getUint32(82, true),
    rarity: dv.getUint8(86),
    edition: dv.getUint32(87, true),
    settled: dv.getUint8(91) !== 0,
    won: dv.getUint8(92) !== 0,
  };
}

export class KickchainReader {
  constructor(private connection: Connection = getConnection()) {}

  marketPda(fixtureId: number, marketType: number, subjectId: number): PublicKey {
    return PublicKey.findProgramAddressSync(
      [Buffer.from("market"), u64seed(fixtureId), Buffer.from([marketType]), u64seed(subjectId)],
      KICKCHAIN_PROGRAM_ID
    )[0];
  }
  predictionPda(user: PublicKey, market: PublicKey): PublicKey {
    return PublicKey.findProgramAddressSync(
      [Buffer.from("prediction"), user.toBuffer(), market.toBuffer()],
      KICKCHAIN_PROGRAM_ID
    )[0];
  }

  async getMarket(fixtureId: number, marketType: number, subjectId: number): Promise<MarketView | null> {
    try {
      const info = await this.connection.getAccountInfo(this.marketPda(fixtureId, marketType, subjectId));
      if (!info) return null;
      return decodeMarket(info.data);
    } catch {
      return null;
    }
  }

  async getUserPredictions(user: PublicKey): Promise<PredictionView[]> {
    const accts = await this.connection.getProgramAccounts(KICKCHAIN_PROGRAM_ID, {
      filters: [{ dataSize: PREDICTION_SIZE }, { memcmp: { offset: 8, bytes: user.toBase58() } }],
    });
    return accts.map((a) => decodePrediction(a.account.data));
  }

  // Leaderboard: rarity-weighted points (won card of rarity r -> weight r+1..).
  async getLeaderboard(): Promise<{ user: string; points: number; wins: number }[]> {
    const accts = await this.connection.getProgramAccounts(KICKCHAIN_PROGRAM_ID, {
      filters: [{ dataSize: PREDICTION_SIZE }],
    });
    const weight = [1, 2, 3, 5]; // common, rare, epic, legendary
    const agg = new Map<string, { points: number; wins: number }>();
    for (const a of accts) {
      const p = decodePrediction(a.account.data);
      if (!p.settled || !p.won) continue;
      const cur = agg.get(p.user) ?? { points: 0, wins: 0 };
      cur.wins += 1;
      cur.points += weight[p.rarity] ?? 1;
      agg.set(p.user, cur);
    }
    return [...agg.entries()]
      .map(([user, v]) => ({ user, ...v }))
      .sort((x, y) => y.points - x.points);
  }
}
