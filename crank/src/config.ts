export interface CrankConfig {
  rpcUrl: string;
  txlineApiOrigin: string;
  txlineJwtUrl: string;
  txlineProgramId: string;
  txlTokenMint: string;
  kickchainProgramId: string;
  walletPath: string;
  serviceLevelId: number;
  weeks: number;
  pollMs: number;
}

export function loadConfig(env: NodeJS.ProcessEnv): CrankConfig {
  const kickchainProgramId = env.KICKCHAIN_PROGRAM_ID;
  if (!kickchainProgramId) throw new Error("KICKCHAIN_PROGRAM_ID is required");
  const apiOrigin = env.TXLINE_API_ORIGIN ?? "https://txline-dev.txodds.com";
  return {
    rpcUrl: env.RPC_URL ?? "https://api.devnet.solana.com",
    txlineApiOrigin: apiOrigin,
    txlineJwtUrl: `${apiOrigin}/auth/guest/start`,
    txlineProgramId: env.TXLINE_PROGRAM_ID ?? "6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J",
    txlTokenMint: env.TXL_TOKEN_MINT ?? "4Zao8ocPhmMgq7PdsYWyxvqySMGx7xb9cMftPMkEokRG",
    kickchainProgramId,
    walletPath: env.WALLET_PATH ?? "./_keys/kickchain-authority.json",
    serviceLevelId: Number(env.SERVICE_LEVEL_ID ?? 1),
    weeks: Number(env.WEEKS ?? 4),
    pollMs: Number(env.POLL_MS ?? 15000),
  };
}
