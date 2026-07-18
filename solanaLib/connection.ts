import { Connection, PublicKey } from "@solana/web3.js";

export const CLUSTER_RPC =
  process.env.EXPO_PUBLIC_SOLANA_RPC ?? "https://api.devnet.solana.com";

export const KICKCHAIN_PROGRAM_ID = new PublicKey(
  process.env.EXPO_PUBLIC_KICKCHAIN_PROGRAM_ID ??
    "BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ"
);

let _conn: Connection | null = null;
export function getConnection(): Connection {
  if (!_conn) _conn = new Connection(CLUSTER_RPC, "confirmed");
  return _conn;
}
