import * as anchor from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import type { MatchOdds } from "../txline/normalizeOdds";
import kickchainIdl from "../../idl/kickchain.json";

function fixtureSeed(fixtureId: number): Buffer {
  const b = Buffer.alloc(8);
  b.writeBigUInt64LE(BigInt(fixtureId));
  return b;
}

export class KickchainClient {
  private program: anchor.Program;
  constructor(
    connection: Connection,
    authority: Keypair,
    private programId: PublicKey
  ) {
    const provider = new anchor.AnchorProvider(connection, new anchor.Wallet(authority), {
      commitment: "confirmed",
    });
    this.program = new anchor.Program(kickchainIdl as anchor.Idl, provider);
  }

  configPda(): PublicKey {
    return PublicKey.findProgramAddressSync([Buffer.from("config")], this.programId)[0];
  }

  // Idempotent: creates the Config (admin = authority) if it does not exist yet.
  async initializeConfig(): Promise<"created" | "exists"> {
    const existing = await this.program.provider.connection.getAccountInfo(this.configPda());
    if (existing) return "exists";
    await (this.program.methods as any).initialize().rpc();
    return "created";
  }

  matchPda(fixtureId: number): PublicKey {
    return PublicKey.findProgramAddressSync(
      [Buffer.from("match"), fixtureSeed(fixtureId)],
      this.programId
    )[0];
  }

  async getMatch(fixtureId: number): Promise<any | null> {
    try {
      return await (this.program.account as any).match.fetch(this.matchPda(fixtureId));
    } catch {
      return null;
    }
  }

  initMatch(fixtureId: number, kickoffTs: number, odds: MatchOdds): Promise<string> {
    return (this.program.methods as any)
      .initMatch(new anchor.BN(fixtureId), new anchor.BN(kickoffTs), odds.home, odds.draw, odds.away)
      .rpc();
  }
  updateMatchOdds(fixtureId: number, status: number, odds: MatchOdds): Promise<string> {
    return (this.program.methods as any)
      .updateMatchOdds(new anchor.BN(fixtureId), status, odds.home, odds.draw, odds.away)
      .rpc();
  }
  settleMatch(fixtureId: number, result: number): Promise<string> {
    return (this.program.methods as any).settleMatch(new anchor.BN(fixtureId), result).rpc();
  }
  settlePrediction(fixtureId: number, predictionPubkey: PublicKey): Promise<string> {
    return (this.program.methods as any)
      .settlePrediction(new anchor.BN(fixtureId))
      .accounts({ prediction: predictionPubkey })
      .rpc();
  }
}
