# Kickchain Phase 6 — NFT Minting + Art Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn each on-chain `Prediction` into a real, wallet-visible **Metaplex Core NFT** — a rendered metal card with rarity-keyed art, IPFS-hosted image + metadata — plus the app-side collectible polish (set/album completion, mint reveal, card detail).

**Architecture:** Minting happens in the **crank (Node)**, not the app — Metaplex/Umi/image-upload are unreliable on Hermes but solid in Node. The crank is payer+authority and mints each asset with `owner = prediction.user` (no second wallet prompt). A local ledger prevents double-mints. Card images are composed server-side (SVG → PNG via `sharp`) so NFTs match the in-app card. Image + metadata JSON are pinned to IPFS. App reads owned `Prediction` accounts (already) and derives set completion; adds mint-reveal + card detail motion.

**Tech Stack:** `@metaplex-foundation/umi(-bundle-defaults)`, `@metaplex-foundation/mpl-core`, `sharp` (SVG rasterize), Pinata IPFS (JWT), existing `@solana/web3.js` crank, RN + Reanimated app.

## Global Constraints

- **Devnet only.** Program id `BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ`. Crank authority = `~/.config/solana/id.json` (`EsmvGS1dSDMUMB2qhdieQLu5XHZsiHiYZN9ZMy6XSC8c`, 8.3 SOL).
- **No Claude attribution in commit messages** (user global rule).
- **Anchor-free** in both app and crank chain code (manual encode/decode). Do NOT add `@coral-xyz/anchor` to any mint path.
- **Rarity bands** (odds ×1000): `<2000` common, `2000–3499` rare, `3500–6999` epic, `>=7000` legendary. Weights `[1,2,3,5]`. Mirror `components/card/rarity.ts` exactly.
- **Market types:** `0=result(1X2)`, `1=over_under`, `2=btts`, `3=team_2plus`.
- **Placeholders now:** every art reference must resolve against bundled placeholder images so the pipeline runs end-to-end before the user supplies real art. Real art swaps in by replacing files + manifest, no code change.
- **Pluggable IPFS:** upload behind an `Uploader` interface; a `MockUploader` (no network) is the default in tests and when `PINATA_JWT` is unset, so the whole pipeline builds/tests without credentials.
- **Idempotent:** re-running the mint pass must never double-mint a prediction (ledger-guarded).

---

## File Structure

**Crank (minting pipeline):**
- `crank/art/manifest.json` — maps `{marketType, rarity}` (+ optional subject/team) → array of image filenames.
- `crank/art/placeholder/*.png` — placeholder hero images (one per rarity min).
- `crank/src/nft/rarity.ts` — rarity band + weight, mirrors app `components/card/rarity.ts`.
- `crank/src/nft/artPool.ts` — deterministic art assignment.
- `crank/src/nft/metadata.ts` — Metaplex JSON metadata builder (pure).
- `crank/src/nft/renderCard.ts` — card data → SVG → PNG buffer (`sharp`).
- `crank/src/nft/uploader.ts` — `Uploader` interface, `PinataUploader`, `MockUploader`, `makeUploader(env)`.
- `crank/src/nft/coreMint.ts` — Metaplex Core mint (umi), owner = user.
- `crank/src/nft/mintLedger.ts` — JSON ledger `crank/state/minted.json` (predictionPubkey → assetId).
- `crank/src/nft/mintPass.ts` — `runMintPassOnce`: find un-minted predictions → art → render → upload → mint → record.
- `crank/scripts/mintCards.ts` — one-shot mint pass over tracked fixtures (ops/demo).
- Tests under `crank/test/`.

**App (collectible polish):**
- `components/collection/sets.ts` — pure set/album completion from owned predictions.
- `app/(tabs)/collection/index.tsx` — set progress badges + "minted NFT" hint.
- `app/(tabs)/matches/[fixtureId].tsx` — mint-reveal (pack-open) after sign.
- `components/card/CardDetail.tsx` — card flip + share.
- Tests under `test/`.

---

### Task 6.1: Crank rarity helper

**Files:**
- Create: `crank/src/nft/rarity.ts`
- Test: `crank/test/rarity.test.ts`

**Interfaces:**
- Produces: `type Rarity = "common" | "rare" | "epic" | "legendary"`; `rarityFromOdds(oddsX1000: number): Rarity`; `RARITY: readonly Rarity[]` (index = on-chain `rarity` u8); `rarityWeight(r: Rarity): number`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { rarityFromOdds, RARITY, rarityWeight } from "../src/nft/rarity";

describe("rarity", () => {
  it("bands odds correctly", () => {
    expect(rarityFromOdds(1999)).toBe("common");
    expect(rarityFromOdds(2000)).toBe("rare");
    expect(rarityFromOdds(3499)).toBe("rare");
    expect(rarityFromOdds(3500)).toBe("epic");
    expect(rarityFromOdds(6999)).toBe("epic");
    expect(rarityFromOdds(7000)).toBe("legendary");
  });
  it("RARITY index maps to on-chain u8 and weights ascend", () => {
    expect(RARITY).toEqual(["common", "rare", "epic", "legendary"]);
    expect(rarityWeight("common")).toBe(1);
    expect(rarityWeight("legendary")).toBe(5);
  });
});
```

- [ ] **Step 2: Run test to verify it fails** — `cd crank && npx vitest run test/rarity.test.ts` → FAIL (module not found).

- [ ] **Step 3: Implement**

```ts
export type Rarity = "common" | "rare" | "epic" | "legendary";
export const RARITY: readonly Rarity[] = ["common", "rare", "epic", "legendary"];
const WEIGHT: Record<Rarity, number> = { common: 1, rare: 2, epic: 3, legendary: 5 };
export function rarityWeight(r: Rarity): number { return WEIGHT[r]; }
export function rarityFromOdds(oddsX1000: number): Rarity {
  if (oddsX1000 >= 7000) return "legendary";
  if (oddsX1000 >= 3500) return "epic";
  if (oddsX1000 >= 2000) return "rare";
  return "common";
}
```

- [ ] **Step 4: Run test to verify it passes.**
- [ ] **Step 5: Commit** — `feat(crank): rarity helper for nft pipeline (mirrors app bands)`.

---

### Task 6.2: Art pool + deterministic assignment

**Files:**
- Create: `crank/art/manifest.json`, `crank/art/placeholder/common.png|rare.png|epic.png|legendary.png` (any small PNGs — generate 512×640 solid-with-label placeholders via `sharp`), `crank/src/nft/artPool.ts`
- Test: `crank/test/artPool.test.ts`

**Interfaces:**
- Consumes: `Rarity` from `./rarity`.
- Produces: `interface ArtRef { file: string; variant: number; }`; `assignArt(opts: { marketType: number; rarity: Rarity; subjectId: number; seed: string }): ArtRef` — deterministic (same seed → same art), picks among the manifest's candidate files for `{marketType,rarity}` (falling back to rarity-only) using a hash of `seed`.

**Manifest shape** (`crank/art/manifest.json`):
```json
{
  "byRarity": {
    "common": ["placeholder/common.png"],
    "rare": ["placeholder/rare.png"],
    "epic": ["placeholder/epic.png"],
    "legendary": ["placeholder/legendary.png"]
  },
  "overrides": {}
}
```
`overrides` is keyed `"<marketType>:<rarity>"` → filenames (empty for now; real art slots here later without code change).

- [ ] **Step 1: Write the failing test**

```ts
import { describe, it, expect } from "vitest";
import { assignArt } from "../src/nft/artPool";

describe("assignArt", () => {
  it("is deterministic for the same seed", () => {
    const a = assignArt({ marketType: 0, rarity: "rare", subjectId: 0, seed: "PRED_A" });
    const b = assignArt({ marketType: 0, rarity: "rare", subjectId: 0, seed: "PRED_A" });
    expect(a).toEqual(b);
    expect(a.file).toContain("rare");
  });
  it("falls back to rarity pool when no override exists", () => {
    const a = assignArt({ marketType: 2, rarity: "legendary", subjectId: 0, seed: "X" });
    expect(a.file).toContain("legendary");
  });
});
```

- [ ] **Step 2: Run — FAIL.**

- [ ] **Step 3: Implement.** Generate placeholder PNGs (a small script or inline `sharp` call producing labelled rectangles per rarity; commit the PNGs). `assignArt` loads the manifest once, resolves candidate list (`overrides["mt:rarity"] ?? byRarity[rarity]`), and selects index `hash(seed) % candidates.length` where `hash` is a small FNV-1a over `seed`. Return `{ file, variant: index }`.

- [ ] **Step 4: Run — PASS.**
- [ ] **Step 5: Commit** — `feat(crank): rarity-keyed art pool with placeholder images + deterministic assignment`.

---

### Task 6.3: Card → PNG compositor

**Files:**
- Create: `crank/src/nft/renderCard.ts`
- Test: `crank/test/renderCard.test.ts`
- Modify: `crank/package.json` (add `sharp`)

**Interfaces:**
- Produces: `interface CardData { name: string; subject: string; marketLabel: string; betLabel: string; oddsX1000: number; rarity: Rarity; edition: number; serialShort: string; artPngPath: string; flag?: string; }`; `buildCardSvg(c: CardData): string` (pure, testable); `renderCardPng(c: CardData): Promise<Buffer>` (rasterizes via sharp).

- [ ] **Step 1: Write the failing test** (test the pure SVG builder; smoke-test rasterize).

```ts
import { describe, it, expect } from "vitest";
import { buildCardSvg, renderCardPng } from "../src/nft/renderCard";

const card = {
  name: "France v Spain", subject: "France", marketLabel: "RESULT",
  betLabel: "France", oddsX1000: 2421, rarity: "rare" as const,
  edition: 1, serialShort: "0001", artPngPath: "crank/art/placeholder/rare.png",
};

describe("renderCard", () => {
  it("SVG embeds the key card fields", () => {
    const svg = buildCardSvg(card);
    expect(svg).toContain("2.42");        // odds formatted
    expect(svg).toContain("France");
    expect(svg).toContain("RARE");        // rarity label
    expect(svg).toContain("0001");        // serial
  });
  it("rasterizes to a non-empty PNG", async () => {
    const png = await renderCardPng(card);
    expect(png.length).toBeGreaterThan(1000);
    expect(png.subarray(1, 4).toString()).toBe("PNG"); // PNG signature
  });
});
```

- [ ] **Step 2: Run — FAIL.**

- [ ] **Step 3: Implement.** Add `sharp`. `buildCardSvg` returns an SVG string (~1024×1280) reproducing the metal card: dark bg, rarity-accent frame, name plate, odds plate (formatted `oddsX1000/1000` to 2dp), rarity label, serial spine, and the art embedded as a `data:image/png;base64,` `<image>` (read `artPngPath`, base64). `renderCardPng` = `sharp(Buffer.from(svg)).png().toBuffer()`. Pull rarity accent colors from a small map matching `theme/kickchain.ts`.

- [ ] **Step 4: Run — PASS.**
- [ ] **Step 5: Commit** — `feat(crank): server-side metal card renderer (SVG -> PNG via sharp)`.

---

### Task 6.4: Pluggable IPFS uploader

**Files:**
- Create: `crank/src/nft/uploader.ts`
- Test: `crank/test/uploader.test.ts`

**Interfaces:**
- Produces: `interface Uploader { uploadImage(bytes: Buffer, name: string): Promise<string>; uploadJson(obj: unknown, name: string): Promise<string>; }`; `class MockUploader implements Uploader` (returns `ipfs://mock/<sha1>`); `class PinataUploader implements Uploader` (JWT via `PINATA_JWT`, posts to `https://api.pinata.cloud/pinning/pinFileToIPFS` / `pinJSONToIPFS`, returns `ipfs://<cid>`); `makeUploader(env: NodeJS.ProcessEnv): Uploader` (Pinata if `PINATA_JWT` set, else Mock, logging which).

- [ ] **Step 1: Write the failing test** (Mock only — no network).

```ts
import { describe, it, expect } from "vitest";
import { MockUploader, makeUploader } from "../src/nft/uploader";

describe("uploader", () => {
  it("MockUploader returns deterministic ipfs uris", async () => {
    const u = new MockUploader();
    const a = await u.uploadImage(Buffer.from("hello"), "a.png");
    const b = await u.uploadImage(Buffer.from("hello"), "a.png");
    expect(a).toBe(b);
    expect(a.startsWith("ipfs://")).toBe(true);
  });
  it("makeUploader falls back to Mock without PINATA_JWT", () => {
    expect(makeUploader({}).constructor.name).toBe("MockUploader");
  });
});
```

- [ ] **Step 2: Run — FAIL.**
- [ ] **Step 3: Implement.** `MockUploader` hashes bytes/json (sha1) → `ipfs://mock/<hash>`. `PinataUploader` uses `fetch` (Node 24 global) with `Authorization: Bearer ${jwt}`, multipart for the image, JSON for metadata; returns `ipfs://${IpfsHash}`. `makeUploader` picks by env.
- [ ] **Step 4: Run — PASS.**
- [ ] **Step 5: Commit** — `feat(crank): pluggable IPFS uploader (Pinata + mock fallback)`.

---

### Task 6.5: Metaplex Core minter

**Files:**
- Create: `crank/src/nft/coreMint.ts`
- Modify: `crank/package.json` (add `@metaplex-foundation/umi`, `@metaplex-foundation/umi-bundle-defaults`, `@metaplex-foundation/mpl-core`)
- Verify: `crank/scripts/_mintSmoke.ts` (temp, not committed) — mints one asset to a throwaway owner on devnet and prints the asset id + explorer URL.

**Interfaces:**
- Produces: `interface CoreMinter { mint(args: { name: string; uri: string; owner: string }): Promise<string> /* assetId */; }`; `makeCoreMinter(rpcUrl: string, authoritySecret: number[]): CoreMinter` (builds umi with the authority as signer/payer, uses `create` from mpl-core with `owner = publicKey(args.owner)`).

- [ ] **Step 1: Implement `coreMint.ts`.** umi = `createUmi(rpcUrl).use(mplCore())`; set identity to the authority keypair (`umi.use(keypairIdentity(...))`). `mint`: `const asset = generateSigner(umi); await create(umi, { asset, name, uri, owner: publicKey(owner) }).sendAndConfirm(umi); return asset.publicKey.toString();`

- [ ] **Step 2: Devnet smoke.** Write `crank/scripts/_mintSmoke.ts` that mints to the crank authority's own pubkey and logs `https://explorer.solana.com/address/<assetId>?cluster=devnet`. Run `npx tsx scripts/_mintSmoke.ts`. Expected: prints an asset id; the URL shows a Core asset.

- [ ] **Step 3: Verify** the asset id resolves on the explorer (Core asset, owner = authority). Delete `_mintSmoke.ts`.

- [ ] **Step 4: Commit** — `feat(crank): metaplex core minter (umi, owner=user)`.

Note: no unit test — real mint is integration-verified via the smoke script (deleted after). The mint pass (6.6) exercises it end-to-end.

---

### Task 6.6: Mint pass + ledger + runner wiring + ops script

**Files:**
- Create: `crank/src/nft/mintLedger.ts`, `crank/src/nft/mintPass.ts`, `crank/scripts/mintCards.ts`
- Modify: `crank/src/index.ts` (call `runMintPassOnce` in the tick, after `runCrankV2Once`)
- Test: `crank/test/mintPass.test.ts` (fake minter/uploader/renderer/ledger — assert flow + no double-mint)

**Interfaces:**
- Consumes: `KickchainClientV2.getMarket/getMarketPredictions`, `assignArt`, `renderCardPng`, `Uploader`, `CoreMinter`, `MintLedger`, `rarityFromOdds`, `fixtureMeta` (team names — port a minimal fixture map into the crank or read from a shared const).
- Produces: `class MintLedger { has(pred: string): boolean; get(pred: string): string | undefined; put(pred: string, assetId: string): void; }` (backed by `crank/state/minted.json`); `interface MintDeps { chain; uploader; minter; ledger; render; fixtures }`; `async function runMintPassOnce(deps, fixtureIds, trackedMarkets): Promise<{ minted: {prediction:string; assetId:string}[] }>`.

**Flow per un-minted prediction:** derive rarity from `odds_at_pick` → `assignArt` (seed = prediction pubkey) → load art PNG → `renderCardPng` → `uploadImage` → `buildMetadata` → `uploadJson` → `minter.mint({ name, uri, owner: prediction.user })` → `ledger.put(pred, assetId)`.

- [ ] **Step 1: Write the failing test.** Fake chain returns 2 predictions on a market; fake uploader/minter/render return stubs; ledger starts empty. Assert: first run mints 2, ledger has 2; second run mints 0 (idempotent).

- [ ] **Step 2: Run — FAIL.**
- [ ] **Step 3: Implement** ledger (read/write JSON, `mkdir -p state`), `runMintPassOnce`, `mintCards.ts` (loads real deps, runs one pass, prints minted asset ids + explorer URLs), and wire into `index.ts`.
- [ ] **Step 4: Run test — PASS.** Then devnet: `npx tsx scripts/mintCards.ts` mints the real France-v-Spain prediction (pick=2) that already exists on-chain; verify the asset appears in the explorer owned by that user.
- [ ] **Step 5: Commit** — `feat(crank): nft mint pass + ledger + runner wiring + mintCards script`.

---

### Task 6.7: App — set/album completion (pure derivation)

**Files:**
- Create: `components/collection/sets.ts`
- Test: `test/collection/sets.test.ts`

**Interfaces:**
- Consumes: `PredictionView` shape (fixtureId, marketType) from `solanaLib/reader`.
- Produces: `interface SetProgress { key: string; label: string; owned: number; total: number; complete: boolean; }`; `deriveSets(preds: {fixtureId:number; marketType:number}[]): SetProgress[]` — team set (all markets for a fixture's teams), matchday set, WC26 album. Totals from `fixtureMap` TRACKED.

- [ ] **Step 1: Write the failing test** — given predictions covering all 3 markets of one fixture, that fixture's team set is `complete`; WC26 album shows `owned` count.
- [ ] **Step 2: Run — FAIL.**
- [ ] **Step 3: Implement** `deriveSets` (pure; totals derived from `TRACKED` + the 3 market types).
- [ ] **Step 4: Run — PASS.**
- [ ] **Step 5: Commit** — `feat(app): set/album completion derivation`.

---

### Task 6.8: App — Collection set badges + minted hint

**Files:**
- Modify: `app/(tabs)/collection/index.tsx`

- [ ] **Step 1:** Add a set-progress header (from `deriveSets`) — pills showing `owned/total` per set, a filled/gold state when complete. Add a small "Minted as an on-chain NFT — check your wallet" caption under each card. Match `theme/kickchain` tokens.
- [ ] **Step 2:** Typecheck + Metro bundle clean.
- [ ] **Step 3: Device-verify** on the emulator (screenshot: Collection shows set pills + cards).
- [ ] **Step 4: Commit** — `feat(app): collection set-completion badges`.

---

### Task 6.9: App — mint reveal + card detail (flip/share) + motion polish

**Files:**
- Modify: `app/(tabs)/matches/[fixtureId].tsx` (reveal after mint)
- Create: `components/card/CardDetail.tsx`
- Modify: `app/(tabs)/collection/index.tsx` (tap card → detail)

- [ ] **Step 1:** Mint reveal — after `signAndSendTransaction` resolves, show a brief "pack-open" overlay (Reanimated scale/opacity + foil shimmer) presenting the minted `Card`, then route to Collection. Respect reduced-motion (skip animation, show card).
- [ ] **Step 2:** `CardDetail` — full-screen card with a flip gesture (front = art/odds, back = attributes: market, pick, odds, rarity, edition, on-chain asset link) and a Share button (`react-native-view-shot` capture → `expo-sharing`; text fallback if capture unavailable — matches existing share behaviour).
- [ ] **Step 3:** Motion polish — entrance stagger on Matches/Collection lists, foil shimmer on rare+ cards. Reduced-motion respected.
- [ ] **Step 4:** Typecheck + bundle clean; **device-verify** the reveal + detail flip on the emulator (screenshots).
- [ ] **Step 5: Commit** — `feat(app): mint reveal + card detail flip/share + motion polish`.

---

## Sequencing & risk

Tasks 6.1–6.6 deliver the **core deliverable** (real NFT in the user's wallet) and are front-loaded — if time runs short, the NFT-in-wallet demo still lands. 6.7–6.9 are app polish that keep the app working and can trail. Each task ends green (tests or device-verified).

**External dependency:** `PINATA_JWT` (free Pinata account) for real IPFS pinning — until it's set, `MockUploader` runs and NFTs carry `ipfs://mock/...` uris (asset still mints; image just won't resolve in wallets). Swap in the JWT and re-run `mintCards.ts` for wallet-visible art. **User art:** drop real images into `crank/art/` + manifest `overrides`; no code change.

## Self-Review

- **Spec coverage (subsystem E):** Core mint (6.5), mint-on-predict via pass (6.6), render→image (6.3), upload (6.4), metadata attributes (6.2 metadata builder — see below), rarity assignment (6.1), art-variant pool (6.2), sets (6.7–6.8), reveal/detail/motion (6.9). ✅
- **Gap found & fixed:** the metadata builder (`crank/src/nft/metadata.ts`) is referenced by 6.6 but had no task. **Fold it into Task 6.2** as a second pure module + test: `buildMetadata(pred, market, imageUri, artRef, teamNames): CoreMetadata` producing `{ name, symbol:"KICK", description, image, attributes:[team,market,pick,odds,rarity,edition,result] }`. Add its test alongside `artPool.test.ts`.
- **Type consistency:** `Rarity` union identical in crank (`nft/rarity.ts`) and app (`components/card/rarity.ts`); `rarityFromOdds` bands identical. `PredictionView` fields (fixtureId, marketType, pick, odds_at_pick, rarity) match `solanaLib/reader.ts` and `kickchainClientV2.ts`.
- **Placeholder scan:** all steps carry concrete code or explicit commands. ✅
