import * as anchor from "@coral-xyz/anchor";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  SystemProgram,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import axios, { AxiosInstance } from "axios";
import nacl from "tweetnacl";
import type { Fixture } from "./normalizeFixture";
import type { OddsPayload } from "./normalizeOdds";
import type { ScoreRecord } from "./normalizeResult";
import type { CrankConfig } from "../config";
import txoracleIdl from "../../idl/txoracle.json";

export interface TxLineFeed {
  getFixtures(competitionId: number, startEpochDay: number): Promise<Fixture[]>;
  getOdds(fixtureId: number): Promise<OddsPayload[]>;
  getScores(fixtureId: number): Promise<ScoreRecord[]>;
}

export class MockTxLineFeed implements TxLineFeed {
  constructor(
    private data: {
      fixtures: Fixture[];
      odds: Record<number, OddsPayload[]>;
      scores: Record<number, ScoreRecord[]>;
    }
  ) {}
  async getFixtures(): Promise<Fixture[]> {
    return this.data.fixtures;
  }
  async getOdds(fixtureId: number): Promise<OddsPayload[]> {
    return this.data.odds[fixtureId] ?? [];
  }
  async getScores(fixtureId: number): Promise<ScoreRecord[]> {
    return this.data.scores[fixtureId] ?? [];
  }
}

// Flatten a raw TxLINE score object into the pure ScoreRecord shape deriveResult expects.
// Goal stats: statKey 1 = participant1 total goals, statKey 2 = participant2 total goals.
export function toScoreRecord(raw: any): ScoreRecord {
  const stat = (key: number): number => {
    const list = raw.stats ?? raw.score?.stats ?? [];
    const s = list.find((x: any) => x.statKey === key || x.key === key);
    return Number(s?.value ?? 0);
  };
  return {
    action: raw.action,
    statusId: Number(raw.statusId ?? raw.score?.statusId ?? 0),
    ts: Number(raw.ts),
    participant1IsHome: Boolean(raw.participant1IsHome),
    participant1Goals: stat(1),
    participant2Goals: stat(2),
  };
}

export class RealTxLineFeed implements TxLineFeed {
  private jwt = "";
  private apiToken = "";
  private http!: AxiosInstance;

  constructor(
    private cfg: CrankConfig,
    private wallet: Keypair,
    private connection: Connection
  ) {}

  async connect(): Promise<void> {
    // 1) guest JWT
    this.jwt = (await axios.post(this.cfg.txlineJwtUrl)).data.token;

    // 2) on-chain subscribe (free tier)
    const provider = new anchor.AnchorProvider(
      this.connection,
      new anchor.Wallet(this.wallet),
      { commitment: "confirmed" }
    );
    const program = new anchor.Program(txoracleIdl as anchor.Idl, provider);
    const tokenMint = new PublicKey(this.cfg.txlTokenMint);
    const ata = getAssociatedTokenAddressSync(
      tokenMint,
      this.wallet.publicKey,
      false,
      TOKEN_2022_PROGRAM_ID
    );
    if (!(await this.connection.getAccountInfo(ata))) {
      const tx = new Transaction().add(
        createAssociatedTokenAccountInstruction(
          this.wallet.publicKey,
          ata,
          this.wallet.publicKey,
          tokenMint,
          TOKEN_2022_PROGRAM_ID,
          ASSOCIATED_TOKEN_PROGRAM_ID
        )
      );
      await sendAndConfirmTransaction(this.connection, tx, [this.wallet], {
        commitment: "confirmed",
      });
    }
    const [pricingMatrix] = PublicKey.findProgramAddressSync(
      [Buffer.from("pricing_matrix")],
      program.programId
    );
    const [treasuryPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("token_treasury_v2")],
      program.programId
    );
    const treasuryVault = getAssociatedTokenAddressSync(
      tokenMint,
      treasuryPda,
      true,
      TOKEN_2022_PROGRAM_ID
    );
    const txSig = await (program.methods as any)
      .subscribe(this.cfg.serviceLevelId, this.cfg.weeks)
      .accounts({
        user: this.wallet.publicKey,
        pricingMatrix,
        tokenMint,
        userTokenAccount: ata,
        tokenTreasuryVault: treasuryVault,
        tokenTreasuryPda: treasuryPda,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    // 3) activate API token (leagues empty -> double colon)
    const message = new TextEncoder().encode(`${txSig}::${this.jwt}`);
    const sig = Buffer.from(
      nacl.sign.detached(message, this.wallet.secretKey)
    ).toString("base64");
    const activation = await axios.post(
      `${this.cfg.txlineApiOrigin}/api/token/activate`,
      { txSig, walletSignature: sig, leagues: [] },
      { headers: { Authorization: `Bearer ${this.jwt}` } }
    );
    // Token may be returned as { token } or as the raw string body.
    this.apiToken = activation.data?.token ?? activation.data;

    // 4) authed client
    this.http = axios.create({
      baseURL: `${this.cfg.txlineApiOrigin}/api`,
      headers: { Authorization: `Bearer ${this.jwt}`, "X-Api-Token": this.apiToken },
    });
  }

  // Raw authed GET — useful for discovery/debugging (e.g. /scores/schedule).
  async raw(path: string): Promise<any> {
    return (await this.http.get(path)).data;
  }

  async getFixtures(competitionId: number, startEpochDay: number): Promise<Fixture[]> {
    return (
      await this.http.get(
        `/fixtures/snapshot?competitionId=${competitionId}&startEpochDay=${startEpochDay}`
      )
    ).data;
  }
  async getOdds(fixtureId: number): Promise<OddsPayload[]> {
    return (await this.http.get(`/odds/snapshot/${fixtureId}?asOf=${Date.now()}`)).data;
  }
  async getScores(fixtureId: number): Promise<ScoreRecord[]> {
    const raw = (await this.http.get(`/scores/snapshot/${fixtureId}`)).data as any[];
    return raw.map(toScoreRecord);
  }
}
