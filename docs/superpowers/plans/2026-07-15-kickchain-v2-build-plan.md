# Kickchain v2 Build Plan (Roadmap + Phase 1)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax. Phases 2–6 get their own detailed plan files when reached.

**Goal:** Turn Kickchain into a pure-football, premium, gacha-style on-chain prediction & collectibles app (per `docs/superpowers/specs/2026-07-15-kickchain-v2-collectible-app-design.md`).

**Architecture:** Expo/React Native app (Matches · Collection · Leaderboard) over an Anchor program (markets + predictions), a TxLINE ingest/settle crank, and Metaplex Core NFT minting. v1 (working 1X2 predictions + stickers) is the base.

**Tech Stack:** Expo SDK 56 / RN 0.85, expo-router, Zustand, `@solana/web3.js` (anchor-free reader/tx), expo-linear-gradient/Skia/Reanimated, Anchor 1.1.2 program (devnet), Metaplex Core (`@metaplex-foundation/mpl-core` + umi).

## Global Constraints

- **Devnet only.** Free-to-play, no real money.
- Reuse v1 patterns: **anchor-free** `solanaLib/` reader + hand-built instructions (anchor's coder is not Hermes-safe); wallet = **sign-only via MWA** + submit to our RPC; refresh blockhash after connect.
- Program id (v1, extended & redeployed in Phase 3): `BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ`.
- Verify on the **Android emulator** (`kickchain` AVD): `adb -s emulator-5554 reverse tcp:8081 tcp:8081`, `npx expo start --dev-client`. UI tasks are device-verified (screenshot), logic tasks are vitest.
- Card aesthetic = the approved **refined metal** direction; rarity tiers Common/Rare/Epic/Legendary; gold accent, Oswald display. AI hero art is a swappable image slot (user supplies styles).

---

## Roadmap (build order)

| Phase | Deliverable | Depends on | Plan |
| --- | --- | --- | --- |
| **1. Strip-down + premium shell + Card** | Pure-football app, 3-tab nav, the metal `Card` component rendering v1 data | — | **This doc (detailed below)** |
| **2. TxLINE player-prop spike** | Answer: does the free feed expose scorer/2+ odds + per-player goal stats? Decide market scope | Phase 1 (or parallel) | short spike doc |
| **3. Program v2** | Anchor program with market types + player props + settlement; redeploy devnet | Phase 2 | own plan |
| **4. Crank v2** | Ingest match + prop odds + player stats; post markets; settle live | Phase 3 | own plan |
| **5. Screens wired on-chain** | Matches → market picker → mint → collection/album → leaderboard, on live data + motion | Phases 3–4 | own plan |
| **6. NFT minting + art pipeline** | Metaplex Core mint on predict; render card → upload → metadata; rarity/sets; art variant pool | Phase 5 | own plan |

Each phase keeps the app working. Player-prop scope (Phases 3–6) may narrow if the Phase 2 spike shows the free feed lacks the data — fall back to match-result cards + any derivable props.

---

# PHASE 1 — Strip-down + premium shell + Card component

**Outcome:** the app opens to a focused, premium three-tab experience (Matches · Collection · Leaderboard) with the new metal `Card` rendering the existing on-chain predictions — no MMA/boxing/AI-analysis anywhere. Biggest visible win; no external dependencies.

## Phase 1 file map

- Remove: `app/(tabs)/home/mma/`, `app/(tabs)/home/box/`, `app/(tabs)/home/futbol/new|loading|result`, `app/(tabs)/home/futbol/worldcup-2026/tournament-winner/`, `app/api/analysis/`, `server/`, and the analysis stores (`useMmaAnalysis`, `useBoxAnalysis`, `useFutbolAnalysis`, `useWc26ChampionHistory`, `useAnalysisTier`, related tabs stores).
- Rework: `app/(tabs)/_layout.tsx` → 3 tabs (Matches, Collection, Leaderboard).
- New: `app/(tabs)/matches/index.tsx`, `app/(tabs)/collection/index.tsx`, `app/(tabs)/leaderboard/index.tsx`.
- New card system: `components/card/Card.tsx` (metal, rarity/foil/market variants), `components/card/rarity.ts` (tier tokens), `theme/kickchain.ts` (design tokens).
- Reuse: `solanaLib/` (reader, fixtureMap, connection, walletAdapter, predictionTx), `stores/useWallet.ts`.

### Task 1.1: Design tokens + rarity system [node-test]

**Files:** Create `theme/kickchain.ts`, `components/card/rarity.ts`, `test/card/rarity.test.ts`

**Produces:** `RARITY = ["common","rare","epic","legendary"]`; `rarityFromOdds(oddsX1000: number): Rarity` (bands: <2.0 common, 2.0–3.5 rare, 3.5–7 epic, ≥7 legendary); `rarityTheme(r): { accent, frame, foil }`; brand tokens (colors, gold accent, spacing, type).

- [ ] Write failing test: `rarityFromOdds(1500)==="common"`, `2500==="rare"`, `4500==="epic"`, `12000==="legendary"`.
- [ ] Run `npx vitest run test/card/rarity.test.ts` → fails.
- [ ] Implement `rarity.ts` (bands + theme map) and `theme/kickchain.ts` (tokens).
- [ ] Run test → passes.
- [ ] Commit: `feat(card): rarity tiers + design tokens`.

### Task 1.2: The metal `Card` component [device]

**Files:** Create `components/card/Card.tsx` (+ `CardArt.tsx` slot). Reuse the refined-metal layout mocked in brainstorming (steel frame via layered shadows, angled name plate, hex rank + odds plates, serial spine, single foil streak, hero art zone).

**Props:** `{ marketLabel, subject, betLabel, oddsX1000, rarity, status: "pending"|"won"|"lost"|"live", artUri?, edition?, serialShort }`.

- [ ] Implement `Card.tsx` per the approved mock (LinearGradient base + frame shadows + foil streak; `CardArt` = `artUri` image or a styled placeholder).
- [ ] Wire rarity → frame/accent/foil from `rarityTheme`.
- [ ] Device check: render a few sample cards on a scratch screen; screenshot; confirm it matches the mock across rarities.
- [ ] Commit: `feat(card): metal Card component with rarity/foil/market variants`.

### Task 1.3: Three-tab shell [device]

**Files:** Modify `app/(tabs)/_layout.tsx`; create `matches/`, `collection/`, `leaderboard/` route dirs; remove the old `home/history/about` tab structure.

- [ ] Replace tabs with Matches · Collection · Leaderboard (icons ⚽ 🃏 🏆), dark premium tab bar.
- [ ] Stub the three screens (headers + empty states) so the app boots.
- [ ] Device check: app opens to Matches, tabs switch, no dead links.
- [ ] Commit: `feat(app): 3-tab shell (matches/collection/leaderboard)`.

### Task 1.4: Matches screen (live odds) [device]

**Files:** `app/(tabs)/matches/index.tsx`. Reuse `KickchainReader.getMatch` + `fixtureMap.TRACKED` (v1) for the tracked fixtures; show live odds; tap → the existing predict flow (temporary until Phase 5 market picker).

- [ ] List tracked matches with odds (from chain) in the premium style.
- [ ] Device check on emulator (fixtures already on-chain from v1).
- [ ] Commit: `feat(matches): premium live-odds list`.

### Task 1.5: Collection screen with `Card` [device]

**Files:** `app/(tabs)/collection/index.tsx`. Replace v1 `stickers.tsx` content; read `getUserPredictions`; render each as the new `Card`; add a set-progress header (static/derived for now).

- [ ] Grid of `Card`s from the user's on-chain predictions; empty state.
- [ ] Device check: minted v1 predictions render as metal cards.
- [ ] Commit: `feat(collection): render on-chain predictions as metal cards`.

### Task 1.6: Leaderboard screen [device]

**Files:** `app/(tabs)/leaderboard/index.tsx`. Reuse `getLeaderboard`; premium rows; rarity-weighted points (weight = tier multiplier).

- [ ] Rows with rank/avatar/wallet/points; wire rarity weighting into the points calc.
- [ ] Device check.
- [ ] Commit: `feat(leaderboard): premium rarity-weighted leaderboard`.

### Task 1.7: Remove legacy code + rebrand [device]

**Files:** Delete the non-football routes/stores/server listed in the file map; drop unused deps (openai, i18n analysis copy) where safe; update `app.config.ts` name/slug to Kickchain.

- [ ] Delete legacy dirs/files; fix imports; ensure the bundle builds (`npx expo export --platform android`).
- [ ] Device check: full app boots, only the 3 tabs exist, no references to removed features.
- [ ] Commit: `chore: remove non-football (mma/box/AI analysis) + rebrand to Kickchain`.

## Phase 1 self-review checklist (run before finishing)

- Bundle builds for Android; app boots to Matches.
- No route/import references MMA, boxing, AI analysis, or WC-champion.
- Cards render across all rarities matching the approved mock.
- v1 on-chain predictions still read + render (collection) and settle/point (leaderboard).

---

## Phases 2–6 (task outlines — each expands into its own plan when reached)

**Phase 2 — TxLINE prop spike** (short): using the `crank` TxLINE client, probe the odds feed for scorer/2+ market types and the scores feed for per-player goal stat keys on a live WC fixture. Document what's available; decide launch markets. Gate for Phases 3–6.

**Phase 3 — Program v2:** add `market_type`, `subject_id`, `line` to a `Market` PDA; `rarity` + `edition` to `Prediction`; `submit_prediction` computes rarity (odds band + blockhash foil roll); `settle_market`/`settle_prediction` branch by market type (result / anytime-scorer / 2+ goals). Update `solanaLib/reader.ts` + `predictionTx.ts` (anchor-free) + crank client for the new layout/discriminators. Redeploy devnet. Anchor TS tests per instruction.

**Phase 4 — Crank v2:** extend normalizers to extract prop odds + per-player goals; post `Market` PDAs per (fixture, market_type, subject); settle by type; run continuously. Vitest for normalizers.

**Phase 5 — Screens on-chain:** market picker (Result/Scorers/Goals tabs) reading on-chain markets; mint reveal animation; collection/album set-completion (team/matchday/WC26) derived from owned predictions; card detail (flip/share); motion polish (framer/reanimated). Device-verified.

**Phase 6 — NFT minting + art:** Metaplex Core mint on `submit_prediction` (server/crank signer for reliability); render card → PNG (view-shot or server renderer) → upload (Irys/IPFS) → metadata (attributes incl. rarity/edition); art-variant pool per player/action (user styles) assigned on mint; sets/badges. Devnet.

## Self-Review (roadmap)

- **Spec coverage:** strip-down (P1.7), UI/cards (P1.2–1.6, P5), program v2 (P3), crank v2 (P4), NFT/art (P6), rarity/sets (P1.1, P3, P5–6). ✅
- **Placeholder scan:** Phases 2–6 are intentionally task-outlines (they expand into full plans post-spike), not placeholders in Phase 1 — Phase 1 tasks are concrete. The player-prop scope is explicitly gated on the Phase 2 spike.
- **Ambiguity:** mint-on-predict vs mint-on-win, and image render location (device vs server), are called out to decide in Phase 6's plan; default = mint-on-predict, server render.
