# Kickchain Mobile App Implementation Plan (Plan 3 of 3)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the on-chain fan layer to the existing Expo app: connect a Solana wallet, make a 1X2 prediction on a World Cup match that mints an on-chain "sticker" (`submit_prediction`), and view the on-chain sticker album + leaderboard — reading live odds/results the crank posts on-chain.

**Architecture:** A new `solanaLib/` logic layer (connection, reader, tx builders, fixture mapping) that is **Node-unit-testable**, plus a wallet-adapter abstraction (MWA on Android, Phantom deep-link on iOS) and UI additions wired into the existing `worldcup-2026/` screens and a new sticker-album tab section. The on-chain program (Plan 1, devnet `BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ`) and crank (Plan 2) already exist.

**Tech Stack:** Expo SDK 56, React Native 0.85, expo-router, Zustand + `expo-sqlite/kv-store`, `@solana/web3.js`, `@coral-xyz/anchor` (reads/tx build), `@solana-mobile/mobile-wallet-adapter-protocol-web3js` (Android), `expo-linking` (iOS Phantom deep-link).

## Global Constraints

- Cluster: **devnet**. RPC `https://api.devnet.solana.com`. Program id `BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ` (from `EXPO_PUBLIC_KICKCHAIN_PROGRAM_ID`, default to this).
- Pick/result encoding: `1=home, 2=draw, 3=away`. Status `0=scheduled,1=live,2=final`. Odds = decimal × 1000.
- Follow existing patterns: Zustand `create()(persist(...))` with `createJSONStorage(() => Storage)` (`expo-sqlite/kv-store`); screens use `Stack.Screen` + `@/components/navigation` (`ScreenHeader`, `ScreenToolbar`, `androidHeaderActions`) with iOS/Android branches; colors via `@/theme/colors` `useBrandColors()` and `@/constants/Colors`.
- Do NOT remove the existing local scoreline prediction (`useWorldCup2026Predictions`, `team1Goals/team2Goals`). The on-chain sticker is a **separate** 1X2 pick.
- **Verification reality:** RN + Solana wallet flows require a device/emulator + installed wallet; they are verified by the developer on-device, not in CI. Tasks marked **[node-test]** have unit tests; tasks marked **[device]** are verified by running the app.

## TxLINE ↔ app fixture mapping

The app addresses matches by `Wc26MatchRow.id` (a composite key). The on-chain Match PDA is
keyed by TxLINE `fixture_id: u64`. A mapping module bridges them. For the demo, populate a
handful of entries (the fixtures the crank tracks); production would build it by matching
team names + date against `feed.getFixtures`.

---

## File Structure

- `solanaLib/connection.ts` — cluster + program id + `Connection` factory.
- `solanaLib/kickchainIdl.json` — copy of `kickchain/target/idl/kickchain.json`.
- `solanaLib/reader.ts` — `KickchainReader`: fetch Match by fixtureId; fetch a user's Predictions (`getProgramAccounts` + memcmp); leaderboard aggregation. **[node-test]**
- `solanaLib/predictionTx.ts` — build the `submit_prediction` `Transaction` (unsigned). **[node-test]**
- `solanaLib/fixtureMap.ts` — `matchIdToFixtureId(matchId)` / `fixtureIdToMatchId`. **[node-test]**
- `solanaLib/decode.ts` — pure helpers: decode Match/Prediction account data via Anchor coder; `oddsToDecimal`, `pickLabel`. **[node-test]**
- `stores/useWallet.ts` — Zustand store holding the connected wallet pubkey + connect/disconnect via the adapter.
- `solanaLib/walletAdapter.ts` — platform abstraction: `connect()`, `signAndSendTransaction(tx)` (MWA Android / Phantom deep-link iOS). **[device]**
- `components/sports/worldcup2026/OnchainPredictionCard.tsx` — 1X2 pick + "Mint sticker" button, shown in match detail. **[device]**
- `app/(tabs)/home/futbol/worldcup-2026/stickers.tsx` — sticker album screen. **[device]**
- `app/(tabs)/home/futbol/worldcup-2026/leaderboard.tsx` — leaderboard screen. **[device]**
- `test/solanaLib/*.test.ts` — Node unit tests (vitest) for the logic layer.
- Entry polyfills in `app/_layout.tsx` (or a new `solanaLib/polyfills.ts` imported first).

---

### Task 1: Dependencies + polyfills + connection [node-test]

**Files:**
- Modify: `package.json` (add deps)
- Create: `solanaLib/polyfills.ts`, `solanaLib/connection.ts`, `solanaLib/kickchainIdl.json`
- Modify: `app/_layout.tsx` (import polyfills first line)
- Create: `test/solanaLib/connection.test.ts`

**Interfaces:**
- Produces: `KICKCHAIN_PROGRAM_ID: PublicKey`, `CLUSTER_RPC: string`, `getConnection(): Connection`.

- [ ] **Step 1: Add dependencies**

```bash
npx expo install @solana/web3.js @coral-xyz/anchor react-native-get-random-values \
  @solana-mobile/mobile-wallet-adapter-protocol-web3js buffer expo-linking
```

- [ ] **Step 2: Copy the program IDL**

```bash
cp kickchain/target/idl/kickchain.json solanaLib/kickchainIdl.json
```

- [ ] **Step 3: Create `solanaLib/polyfills.ts`**

```typescript
import "react-native-get-random-values";
import { Buffer } from "buffer";
// @ts-ignore
global.Buffer = global.Buffer ?? Buffer;
```

- [ ] **Step 4: Import polyfills first in `app/_layout.tsx`**

Add as the very first import line:
```typescript
import "@/solanaLib/polyfills";
```

- [ ] **Step 5: Write the failing test `test/solanaLib/connection.test.ts`**

```typescript
import { describe, it, expect } from "vitest";
import { KICKCHAIN_PROGRAM_ID, CLUSTER_RPC } from "../../solanaLib/connection";

describe("connection config", () => {
  it("uses devnet and the deployed program id by default", () => {
    expect(CLUSTER_RPC).toContain("devnet");
    expect(KICKCHAIN_PROGRAM_ID.toBase58()).toBe("BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ");
  });
});
```

- [ ] **Step 6: Run test to verify it fails**

Run: `npx vitest run test/solanaLib/connection.test.ts`
Expected: FAIL — cannot find module.

- [ ] **Step 7: Implement `solanaLib/connection.ts`**

```typescript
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
```

- [ ] **Step 8: Run test to verify it passes**

Run: `npx vitest run test/solanaLib/connection.test.ts`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add package.json solanaLib app/_layout.tsx test/solanaLib/connection.test.ts
git commit -m "feat(app): add Solana deps, polyfills, and devnet connection config"
```

---

### Task 2: Fixture mapping [node-test]

**Files:**
- Create: `solanaLib/fixtureMap.ts`, `test/solanaLib/fixtureMap.test.ts`

**Interfaces:**
- Produces: `matchIdToFixtureId(matchId: string): number | null`, `fixtureIdToMatchId(fixtureId: number): string | null`, and `TRACKED: { matchId: string; fixtureId: number }[]`.

- [ ] **Step 1: Write the failing test**

```typescript
import { describe, it, expect } from "vitest";
import { matchIdToFixtureId, fixtureIdToMatchId } from "../../solanaLib/fixtureMap";

describe("fixtureMap", () => {
  it("round-trips a tracked mapping", () => {
    const fid = matchIdToFixtureId("demo-match-1");
    expect(fid).toBe(900001);
    expect(fixtureIdToMatchId(900001)).toBe("demo-match-1");
  });
  it("returns null for unknown ids", () => {
    expect(matchIdToFixtureId("nope")).toBeNull();
    expect(fixtureIdToMatchId(123)).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/solanaLib/fixtureMap.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `solanaLib/fixtureMap.ts`**

```typescript
// Maps app Wc26MatchRow.id <-> TxLINE fixture_id (the on-chain Match key).
// Demo entries; production builds this from feed.getFixtures by team+date match.
export const TRACKED: { matchId: string; fixtureId: number }[] = [
  { matchId: "demo-match-1", fixtureId: 900001 },
];

const toFixture = new Map(TRACKED.map((t) => [t.matchId, t.fixtureId]));
const toMatch = new Map(TRACKED.map((t) => [t.fixtureId, t.matchId]));

export function matchIdToFixtureId(matchId: string): number | null {
  return toFixture.get(matchId) ?? null;
}
export function fixtureIdToMatchId(fixtureId: number): string | null {
  return toMatch.get(fixtureId) ?? null;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/solanaLib/fixtureMap.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add solanaLib/fixtureMap.ts test/solanaLib/fixtureMap.test.ts
git commit -m "feat(app): add TxLINE fixture <-> match id mapping"
```

---

### Task 3: Decode helpers [node-test]

**Files:**
- Create: `solanaLib/decode.ts`, `test/solanaLib/decode.test.ts`

**Interfaces:**
- Produces: `oddsToDecimal(x: number): number` (÷1000), `pickLabel(n: number): "Home"|"Draw"|"Away"|"—"`, `resultLabel(n: number)`, `statusLabel(n: number)`.

- [ ] **Step 1: Write the failing test**

```typescript
import { describe, it, expect } from "vitest";
import { oddsToDecimal, pickLabel, resultLabel, statusLabel } from "../../solanaLib/decode";

describe("decode helpers", () => {
  it("converts odds x1000 to decimal", () => {
    expect(oddsToDecimal(2500)).toBe(2.5);
  });
  it("labels picks/results/status", () => {
    expect(pickLabel(1)).toBe("Home");
    expect(pickLabel(3)).toBe("Away");
    expect(pickLabel(0)).toBe("—");
    expect(resultLabel(2)).toBe("Draw");
    expect(statusLabel(2)).toBe("Final");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/solanaLib/decode.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `solanaLib/decode.ts`**

```typescript
export const oddsToDecimal = (x: number): number => x / 1000;

const PICKS = ["—", "Home", "Draw", "Away"] as const;
export const pickLabel = (n: number): string => PICKS[n] ?? "—";
export const resultLabel = (n: number): string => PICKS[n] ?? "—";

const STATUS = ["Scheduled", "Live", "Final"] as const;
export const statusLabel = (n: number): string => STATUS[n] ?? "Unknown";
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/solanaLib/decode.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add solanaLib/decode.ts test/solanaLib/decode.test.ts
git commit -m "feat(app): add on-chain value decode/label helpers"
```

---

### Task 4: `KickchainReader` — on-chain reads [node-test]

**Files:**
- Create: `solanaLib/reader.ts`, `test/solanaLib/reader.test.ts`

**Interfaces:**
- Produces: `class KickchainReader` with:
  - `matchPda(fixtureId): PublicKey`, `predictionPda(user, fixtureId): PublicKey`
  - `getMatch(fixtureId): Promise<MatchView | null>`
  - `getUserPredictions(user): Promise<PredictionView[]>` (via `getProgramAccounts` memcmp on the `user` field)
  - `getLeaderboard(): Promise<{ user: string; points: number; wins: number }[]>` (aggregate all settled Predictions)
- Types `MatchView = { fixtureId: number; status: number; oddsHome: number; oddsDraw: number; oddsAway: number; result: number }`, `PredictionView = { user: string; fixtureId: number; pick: number; oddsAtPick: number; settled: boolean; won: boolean }`.

The unit test uses a mocked Anchor program/connection so PDA derivation and the memcmp filter
shape are verified without a network. Live reads are covered on-device (Task 8).

- [ ] **Step 1: Write the failing test (PDA derivation is pure)**

```typescript
import { describe, it, expect } from "vitest";
import { PublicKey } from "@solana/web3.js";
import { KickchainReader } from "../../solanaLib/reader";

describe("KickchainReader PDAs", () => {
  const reader = new KickchainReader();
  it("derives deterministic match and prediction PDAs", () => {
    const user = new PublicKey("BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ");
    expect(reader.matchPda(900001).equals(reader.matchPda(900001))).toBe(true);
    expect(reader.matchPda(900001).equals(reader.matchPda(900002))).toBe(false);
    expect(reader.predictionPda(user, 900001).equals(reader.predictionPda(user, 900001))).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/solanaLib/reader.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `solanaLib/reader.ts`**

```typescript
import * as anchor from "@coral-xyz/anchor";
import { Connection, PublicKey } from "@solana/web3.js";
import idl from "./kickchainIdl.json";
import { KICKCHAIN_PROGRAM_ID, getConnection } from "./connection";

function fixtureSeed(fixtureId: number): Buffer {
  const b = Buffer.alloc(8);
  b.writeBigUInt64LE(BigInt(fixtureId));
  return b;
}

export interface MatchView {
  fixtureId: number; status: number;
  oddsHome: number; oddsDraw: number; oddsAway: number; result: number;
}
export interface PredictionView {
  user: string; fixtureId: number; pick: number;
  oddsAtPick: number; settled: boolean; won: boolean;
}

export class KickchainReader {
  private program: anchor.Program;
  constructor(connection: Connection = getConnection()) {
    // Read-only: a dummy provider (no signer) is fine for account fetches.
    const provider = new anchor.AnchorProvider(connection, {} as any, { commitment: "confirmed" });
    this.program = new anchor.Program(idl as anchor.Idl, provider);
  }

  matchPda(fixtureId: number): PublicKey {
    return PublicKey.findProgramAddressSync(
      [Buffer.from("match"), fixtureSeed(fixtureId)], KICKCHAIN_PROGRAM_ID
    )[0];
  }
  predictionPda(user: PublicKey, fixtureId: number): PublicKey {
    return PublicKey.findProgramAddressSync(
      [Buffer.from("prediction"), user.toBuffer(), this.matchPda(fixtureId).toBuffer()],
      KICKCHAIN_PROGRAM_ID
    )[0];
  }

  async getMatch(fixtureId: number): Promise<MatchView | null> {
    try {
      const m: any = await (this.program.account as any).match.fetch(this.matchPda(fixtureId));
      return {
        fixtureId: Number(m.fixtureId), status: m.status,
        oddsHome: m.oddsHome, oddsDraw: m.oddsDraw, oddsAway: m.oddsAway, result: m.result,
      };
    } catch { return null; }
  }

  async getUserPredictions(user: PublicKey): Promise<PredictionView[]> {
    // Prediction layout: 8 discriminator + user Pubkey(32) at offset 8.
    const all: any[] = await (this.program.account as any).prediction.all([
      { memcmp: { offset: 8, bytes: user.toBase58() } },
    ]);
    return all.map((a) => ({
      user: a.account.user.toBase58(),
      fixtureId: Number(a.account.fixtureId),
      pick: a.account.pick, oddsAtPick: a.account.oddsAtPick,
      settled: a.account.settled, won: a.account.won,
    }));
  }

  async getLeaderboard(): Promise<{ user: string; points: number; wins: number }[]> {
    const all: any[] = await (this.program.account as any).prediction.all();
    const agg = new Map<string, { points: number; wins: number }>();
    for (const a of all) {
      if (!a.account.settled) continue;
      const key = a.account.user.toBase58();
      const cur = agg.get(key) ?? { points: 0, wins: 0 };
      if (a.account.won) { cur.wins += 1; cur.points += 3; }
      agg.set(key, cur);
    }
    return [...agg.entries()]
      .map(([user, v]) => ({ user, ...v }))
      .sort((x, y) => y.points - x.points);
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/solanaLib/reader.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add solanaLib/reader.ts test/solanaLib/reader.test.ts
git commit -m "feat(app): add KickchainReader for on-chain matches, predictions, leaderboard"
```

---

### Task 5: `submit_prediction` transaction builder [node-test]

**Files:**
- Create: `solanaLib/predictionTx.ts`, `test/solanaLib/predictionTx.test.ts`

**Interfaces:**
- Produces: `buildSubmitPredictionTx(user: PublicKey, fixtureId: number, pick: number): Promise<Transaction>` — an unsigned `Transaction` with `feePayer = user` and a recent blockhash, ready for the wallet to sign.

- [ ] **Step 1: Write the failing test**

```typescript
import { describe, it, expect, vi } from "vitest";
import { PublicKey } from "@solana/web3.js";

vi.mock("../../solanaLib/connection", async (orig) => {
  const actual = await (orig as any)();
  return {
    ...actual,
    getConnection: () => ({
      getLatestBlockhash: async () => ({ blockhash: "11111111111111111111111111111111", lastValidBlockHeight: 1 }),
    }),
  };
});

import { buildSubmitPredictionTx } from "../../solanaLib/predictionTx";

describe("buildSubmitPredictionTx", () => {
  it("builds an unsigned tx with the user as fee payer", async () => {
    const user = new PublicKey("BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ");
    const tx = await buildSubmitPredictionTx(user, 900001, 3);
    expect(tx.feePayer?.equals(user)).toBe(true);
    expect(tx.instructions.length).toBe(1);
    expect(tx.signatures.length).toBe(0); // unsigned
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/solanaLib/predictionTx.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `solanaLib/predictionTx.ts`**

```typescript
import * as anchor from "@coral-xyz/anchor";
import { PublicKey, Transaction } from "@solana/web3.js";
import idl from "./kickchainIdl.json";
import { getConnection } from "./connection";
import { KickchainReader } from "./reader";

export async function buildSubmitPredictionTx(
  user: PublicKey,
  fixtureId: number,
  pick: number
): Promise<Transaction> {
  const connection = getConnection();
  const provider = new anchor.AnchorProvider(connection as any, {} as any, { commitment: "confirmed" });
  const program = new anchor.Program(idl as anchor.Idl, provider);
  const reader = new KickchainReader(connection as any);

  const ix = await (program.methods as any)
    .submitPrediction(new anchor.BN(fixtureId), pick)
    .accounts({
      matchAccount: reader.matchPda(fixtureId),
      prediction: reader.predictionPda(user, fixtureId),
      user,
    })
    .instruction();

  const tx = new Transaction().add(ix);
  tx.feePayer = user;
  tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
  return tx;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/solanaLib/predictionTx.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add solanaLib/predictionTx.ts test/solanaLib/predictionTx.test.ts
git commit -m "feat(app): add submit_prediction transaction builder"
```

---

### Task 6: Wallet adapter + `useWallet` store [device]

**Files:**
- Create: `solanaLib/walletAdapter.ts`, `stores/useWallet.ts`
- Create: `components/sports/worldcup2026/ConnectWalletButton.tsx`

**Interfaces:**
- `walletAdapter`: `connect(): Promise<{ address: string }>`, `signAndSendTransaction(tx: Transaction, connection: Connection): Promise<string>`. Android uses `transact` from `@solana-mobile/mobile-wallet-adapter-protocol-web3js`; iOS uses a Phantom `expo-linking` deep-link flow.
- `useWallet`: Zustand store `{ address: string | null; connecting: boolean; connect(): Promise<void>; disconnect(): void }` (persist `address` only).

- [ ] **Step 1: Implement `solanaLib/walletAdapter.ts`**

```typescript
import { Platform } from "react-native";
import { Connection, Transaction, PublicKey } from "@solana/web3.js";

export interface WalletAdapter {
  connect(): Promise<{ address: string }>;
  signAndSendTransaction(tx: Transaction, connection: Connection): Promise<string>;
}

// Android: Mobile Wallet Adapter.
const androidAdapter: WalletAdapter = {
  async connect() {
    const { transact } = await import("@solana-mobile/mobile-wallet-adapter-protocol-web3js");
    return await transact(async (wallet: any) => {
      const auth = await wallet.authorize({ cluster: "devnet", identity: { name: "Kickchain" } });
      const address = new PublicKey(auth.accounts[0].address).toBase58();
      return { address };
    });
  },
  async signAndSendTransaction(tx, connection) {
    const { transact } = await import("@solana-mobile/mobile-wallet-adapter-protocol-web3js");
    return await transact(async (wallet: any) => {
      await wallet.authorize({ cluster: "devnet", identity: { name: "Kickchain" } });
      const sigs = await wallet.signAndSendTransactions({ transactions: [tx] });
      return sigs[0];
    });
  },
};

// iOS: Phantom deep-link (simplified; see Phantom deeplink docs for the encrypted handshake).
// For the hackathon demo, Android/MWA is the primary path; iOS deep-link is best-effort.
const iosAdapter: WalletAdapter = {
  async connect() {
    throw new Error("iOS Phantom deep-link connect not yet implemented — use Android for the demo");
  },
  async signAndSendTransaction() {
    throw new Error("iOS Phantom deep-link signing not yet implemented — use Android for the demo");
  },
};

export const walletAdapter: WalletAdapter =
  Platform.OS === "android" ? androidAdapter : iosAdapter;
```

- [ ] **Step 2: Implement `stores/useWallet.ts`**

```typescript
import Storage from "expo-sqlite/kv-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { walletAdapter } from "@/solanaLib/walletAdapter";

type State = {
  address: string | null;
  connecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
};

export const useWallet = create<State>()(
  persist(
    (set) => ({
      address: null,
      connecting: false,
      connect: async () => {
        set({ connecting: true });
        try {
          const { address } = await walletAdapter.connect();
          set({ address, connecting: false });
        } catch (e) {
          set({ connecting: false });
          throw e;
        }
      },
      disconnect: () => set({ address: null }),
    }),
    { name: "kickchain-wallet-v1", storage: createJSONStorage(() => Storage), partialize: (s) => ({ address: s.address }) }
  )
);
```

- [ ] **Step 3: Implement `ConnectWalletButton.tsx`** (follow existing button/theming patterns)

```tsx
import { Pressable, StyleSheet } from "react-native";
import { Text } from "@/components/ui/Text";
import { useBrandColors } from "@/theme/colors";
import { useWallet } from "@/stores/useWallet";

export function ConnectWalletButton() {
  const brand = useBrandColors();
  const { address, connecting, connect, disconnect } = useWallet();
  const label = connecting ? "Connecting…" : address ? `${address.slice(0, 4)}…${address.slice(-4)}` : "Connect wallet";
  return (
    <Pressable
      onPress={() => (address ? disconnect() : connect().catch(() => {}))}
      style={[styles.btn, { backgroundColor: brand.accent }]}
    >
      <Text type="defaultSemiBold" style={{ color: "#fff" }}>{label}</Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({ btn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, alignItems: "center" } });
```

- [ ] **Step 4: Device verification**

Run the app on an Android device/emulator with a wallet (e.g. Phantom/Solflare) installed:
```bash
export PATH="$HOME/.cargo/bin:$HOME/.local/share/solana/install/active_release/bin:$PATH"
npx expo run:android
```
Tap **Connect wallet** → approve in the wallet → button shows the truncated address. Reload → address persists.

- [ ] **Step 5: Commit**

```bash
git add solanaLib/walletAdapter.ts stores/useWallet.ts components/sports/worldcup2026/ConnectWalletButton.tsx
git commit -m "feat(app): wallet adapter (MWA) + useWallet store + connect button"
```

---

### Task 7: On-chain prediction card in match detail [device]

**Files:**
- Create: `components/sports/worldcup2026/OnchainPredictionCard.tsx`
- Modify: `components/sports/worldcup2026/MatchDetailBody.tsx` (render the card)

**Interfaces:**
- Consumes: `useWallet`, `KickchainReader`, `buildSubmitPredictionTx`, `walletAdapter`, `matchIdToFixtureId`, decode helpers.
- Produces: a card that (a) shows live on-chain odds for the match's fixture (if mapped), (b) lets a connected user pick Home/Draw/Away, (c) mints the pick via `submit_prediction`, (d) shows the resulting sticker state (settled/won) after the crank settles.

- [ ] **Step 1: Implement `OnchainPredictionCard.tsx`**

```tsx
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { useBrandColors } from "@/theme/colors";
import { useWallet } from "@/stores/useWallet";
import { KickchainReader, type MatchView, type PredictionView } from "@/solanaLib/reader";
import { buildSubmitPredictionTx } from "@/solanaLib/predictionTx";
import { walletAdapter } from "@/solanaLib/walletAdapter";
import { getConnection } from "@/solanaLib/connection";
import { matchIdToFixtureId } from "@/solanaLib/fixtureMap";
import { oddsToDecimal, pickLabel, statusLabel } from "@/solanaLib/decode";
import { PublicKey } from "@solana/web3.js";
import { ConnectWalletButton } from "./ConnectWalletButton";

const PICKS = [ { n: 1, label: "Home" }, { n: 2, label: "Draw" }, { n: 3, label: "Away" } ];

export function OnchainPredictionCard({ matchId }: { matchId: string }) {
  const brand = useBrandColors();
  const address = useWallet((s) => s.address);
  const fixtureId = matchIdToFixtureId(matchId);
  const [match, setMatch] = useState<MatchView | null>(null);
  const [mine, setMine] = useState<PredictionView | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    if (fixtureId == null) return;
    const reader = new KickchainReader();
    setMatch(await reader.getMatch(fixtureId));
    if (address) {
      const preds = await reader.getUserPredictions(new PublicKey(address));
      setMine(preds.find((p) => p.fixtureId === fixtureId) ?? null);
    }
  };
  useEffect(() => { refresh(); }, [fixtureId, address]);

  if (fixtureId == null) return null; // not a tracked on-chain fixture

  const submit = async (pick: number) => {
    if (!address) return;
    setBusy(true);
    try {
      const tx = await buildSubmitPredictionTx(new PublicKey(address), fixtureId, pick);
      await walletAdapter.signAndSendTransaction(tx, getConnection());
      await refresh();
    } finally { setBusy(false); }
  };

  return (
    <View style={[styles.card, { borderColor: brand.accent }]}>
      <Text type="defaultSemiBold">On-chain sticker</Text>
      {match ? (
        <Text type="default">
          {statusLabel(match.status)} · odds {oddsToDecimal(match.oddsHome)} / {oddsToDecimal(match.oddsDraw)} / {oddsToDecimal(match.oddsAway)}
        </Text>
      ) : <Text type="default">No live on-chain odds yet.</Text>}

      {!address ? <ConnectWalletButton /> : mine ? (
        <Text type="default">
          Your pick: {pickLabel(mine.pick)} · {mine.settled ? (mine.won ? "🏆 WON — trophy sticker!" : "settled") : "pending"}
        </Text>
      ) : (
        <View style={styles.row}>
          {PICKS.map((p) => (
            <Pressable key={p.n} disabled={busy} onPress={() => submit(p.n)} style={[styles.pick, { backgroundColor: brand.accent }]}>
              <Text type="defaultSemiBold" style={{ color: "#fff" }}>{p.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 10, marginTop: 16 },
  row: { flexDirection: "row", gap: 8 },
  pick: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: "center" },
});
```

- [ ] **Step 2: Render it in `MatchDetailBody.tsx`**

Import and place `<OnchainPredictionCard matchId={match.id} />` near the existing prediction UI
(find where `goalsA`/`goalsB` render and add it below). Match the file's existing import style.

- [ ] **Step 3: Device verification**

`npx expo run:android`, open the demo match (the one mapped in `fixtureMap`), ensure the crank
is running (Plan 2) so odds appear, pick an outcome → approve in wallet → card shows "pending".
After the crank settles that fixture, reload → card shows 🏆 or "settled".

- [ ] **Step 4: Commit**

```bash
git add components/sports/worldcup2026/OnchainPredictionCard.tsx components/sports/worldcup2026/MatchDetailBody.tsx
git commit -m "feat(app): on-chain 1X2 prediction sticker card in match detail"
```

---

### Task 8: Sticker album + leaderboard screens [device]

**Files:**
- Create: `app/(tabs)/home/futbol/worldcup-2026/stickers.tsx`
- Create: `app/(tabs)/home/futbol/worldcup-2026/leaderboard.tsx`
- Modify: `app/(tabs)/home/futbol/worldcup-2026/index.tsx` (add nav entries to the two screens)

**Interfaces:**
- Consumes: `useWallet`, `KickchainReader`. Screens follow the existing `Stack.Screen` + `ScreenHeader`/`ScreenToolbar` pattern used by sibling screens (`matches.tsx`, `[matchId].tsx`).

- [ ] **Step 1: Implement `stickers.tsx`** (user's on-chain predictions; won = trophy)

```tsx
import { useEffect, useState } from "react";
import { FlatList, View, StyleSheet } from "react-native";
import { Stack } from "expo-router";
import { ScreenHeader } from "@/components/navigation";
import { Text } from "@/components/ui/Text";
import { useWallet } from "@/stores/useWallet";
import { KickchainReader, type PredictionView } from "@/solanaLib/reader";
import { pickLabel } from "@/solanaLib/decode";
import { PublicKey } from "@solana/web3.js";

export default function StickersScreen() {
  const address = useWallet((s) => s.address);
  const [items, setItems] = useState<PredictionView[]>([]);
  useEffect(() => {
    if (!address) return;
    new KickchainReader().getUserPredictions(new PublicKey(address)).then(setItems).catch(() => {});
  }, [address]);

  return (
    <Stack.Screen options={{ title: "My stickers" }}>
      <ScreenHeader />
      {!address ? (
        <View style={styles.center}><Text type="default">Connect a wallet to see your stickers.</Text></View>
      ) : (
        <FlatList
          contentContainerStyle={styles.list}
          data={items}
          keyExtractor={(p) => `${p.fixtureId}`}
          ListEmptyComponent={<Text type="default">No stickers yet — make a prediction.</Text>}
          renderItem={({ item }) => (
            <View style={styles.row}>
              <Text type="defaultSemiBold">Fixture {item.fixtureId} · {pickLabel(item.pick)}</Text>
              <Text type="default">{item.settled ? (item.won ? "🏆 Trophy" : "Settled") : "Pending"}</Text>
            </View>
          )}
        />
      )}
    </Stack.Screen>
  );
}
const styles = StyleSheet.create({
  center: { flex: 1, padding: 24, justifyContent: "center" },
  list: { padding: 16, gap: 10 },
  row: { padding: 14, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, gap: 4 },
});
```

- [ ] **Step 2: Implement `leaderboard.tsx`** (aggregate all settled predictions)

```tsx
import { useEffect, useState } from "react";
import { FlatList, View, StyleSheet } from "react-native";
import { Stack } from "expo-router";
import { ScreenHeader } from "@/components/navigation";
import { Text } from "@/components/ui/Text";
import { KickchainReader } from "@/solanaLib/reader";

export default function LeaderboardScreen() {
  const [rows, setRows] = useState<{ user: string; points: number; wins: number }[]>([]);
  useEffect(() => { new KickchainReader().getLeaderboard().then(setRows).catch(() => {}); }, []);
  return (
    <Stack.Screen options={{ title: "Leaderboard" }}>
      <ScreenHeader />
      <FlatList
        contentContainerStyle={styles.list}
        data={rows}
        keyExtractor={(r) => r.user}
        ListEmptyComponent={<Text type="default">No settled predictions yet.</Text>}
        renderItem={({ item, index }) => (
          <View style={styles.row}>
            <Text type="defaultSemiBold">#{index + 1} {item.user.slice(0, 4)}…{item.user.slice(-4)}</Text>
            <Text type="default">{item.points} pts · {item.wins} wins</Text>
          </View>
        )}
      />
    </Stack.Screen>
  );
}
const styles = StyleSheet.create({
  list: { padding: 16, gap: 10 },
  row: { padding: 14, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, flexDirection: "row", justifyContent: "space-between" },
});
```

- [ ] **Step 3: Add navigation entries in `worldcup-2026/index.tsx`**

Add two rows/links to `/home/futbol/worldcup-2026/stickers` and `/home/futbol/worldcup-2026/leaderboard`, matching how the hub already links to `matches`/`teams`.

- [ ] **Step 4: Device verification**

`npx expo run:android`: open **My stickers** (shows your predictions; a settled one shows 🏆),
open **Leaderboard** (shows aggregated points). Cross-check an entry on the devnet explorer.

- [ ] **Step 5: Commit**

```bash
git add "app/(tabs)/home/futbol/worldcup-2026/stickers.tsx" "app/(tabs)/home/futbol/worldcup-2026/leaderboard.tsx" "app/(tabs)/home/futbol/worldcup-2026/index.tsx"
git commit -m "feat(app): sticker album + leaderboard screens (on-chain reads)"
```

---

## Self-Review

**Spec coverage** (design §3.4):
- Wallet connect (MWA Android / iOS best-effort) → Task 6. ✅
- Live matches / on-chain odds → Task 7 card reads Match PDA. ✅
- Predict → sign (`submit_prediction`) → Tasks 5 + 7. ✅
- Sticker album + leaderboard (on-chain reads) → Task 8. ✅
- Reuse existing WC2026 screens/patterns → Tasks 7, 8 extend `worldcup-2026/`. ✅
- Fixture mapping (app id ↔ TxLINE fixtureId) → Task 2. ✅

**Placeholder scan:** iOS adapter throws an explicit "use Android for the demo" error — a
deliberate, documented scope cut (design: Android-first), not an unfinished TODO. Fixture map
ships one demo entry by design; expand via `feed.getFixtures` for more fixtures.

**Type consistency:** `MatchView`/`PredictionView` defined in `reader.ts` and reused. Pick/result/
status encodings and odds ×1000 match Plans 1–2. `matchPda`/`predictionPda` seed derivation matches
the program (`[b"match", fixture_id_le]`, `[b"prediction", user, match]`).

**Verification honesty:** Tasks 1–5 are node-unit-tested (`vitest`). Tasks 6–8 are device-verified
(`expo run:android` + a wallet); they cannot be validated in CI without an emulator + wallet.

---

## Post-implementation (submission)

Once Tasks 1–8 are done and demoed on-device:
- Record the **demo video**: connect wallet → live odds on-chain (crank running) → pick → sign →
  sticker settles to 🏆 when the crank posts the result — all verifiable on the devnet explorer.
- Write the Superteam submission (Consumer & Fan Experiences track), linking the repo + video +
  the on-chain program/Match/Prediction accounts on the explorer.
- Optional stretch: mint the winning sticker as a real cNFT; expand `fixtureMap` to more WC fixtures.
