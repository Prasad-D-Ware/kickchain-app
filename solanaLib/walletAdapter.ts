import { Platform } from "react-native";
import { Connection, Transaction, PublicKey } from "@solana/web3.js";

export interface WalletAdapter {
  connect(): Promise<{ address: string }>;
  signAndSendTransaction(tx: Transaction, connection: Connection): Promise<string>;
}

// Android: Mobile Wallet Adapter.
const androidAdapter: WalletAdapter = {
  async connect() {
    const { transact } = await import(
      "@solana-mobile/mobile-wallet-adapter-protocol-web3js"
    );
    return await transact(async (wallet: any) => {
      const auth = await wallet.authorize({
        cluster: "devnet",
        identity: { name: "Kickchain" },
      });
      const address = new PublicKey(
        Buffer.from(auth.accounts[0].address, "base64")
      ).toBase58();
      return { address };
    });
  },
  async signAndSendTransaction(tx, connection) {
    const { transact } = await import(
      "@solana-mobile/mobile-wallet-adapter-protocol-web3js"
    );
    // Wallet only signs; we submit to our devnet RPC. Avoids the wallet's
    // sign-and-send param validation and guarantees the tx lands on devnet.
    const signed = await transact(async (wallet: any) => {
      await wallet.authorize({
        cluster: "devnet",
        identity: { name: "Kickchain" },
      });
      // Refresh the blockhash AFTER the connect prompt so it doesn't expire
      // while the user approves (blockhashes live ~60-90s).
      tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
      const signedTxs = await wallet.signTransactions({ transactions: [tx] });
      return signedTxs[0] as Transaction;
    });
    const sig = await connection.sendRawTransaction(signed.serialize(), {
      skipPreflight: false,
      maxRetries: 5,
    });
    await connection.confirmTransaction(sig, "confirmed");
    return sig;
  },
};

// iOS: Phantom deep-link (encrypted handshake). Android/MWA is the primary demo path;
// iOS deep-link is best-effort and intentionally unimplemented for the hackathon build.
const iosAdapter: WalletAdapter = {
  async connect() {
    throw new Error(
      "iOS Phantom deep-link connect not yet implemented — use Android for the demo"
    );
  },
  async signAndSendTransaction() {
    throw new Error(
      "iOS Phantom deep-link signing not yet implemented — use Android for the demo"
    );
  },
};

export const walletAdapter: WalletAdapter =
  Platform.OS === "android" ? androidAdapter : iosAdapter;
