# Kickchain v2 — Pure Football Collectible Prediction App — Design Spec

**Date:** 2026-07-15
**Supersedes/extends:** the original Kickchain design (`2026-07-12-kickchain-worldcup-hackathon-design.md`). v1 (on-chain 1X2 predictions + basic stickers) is working; this is the premium, focused, collectible-first redesign.

---

## 1. Vision

Kickchain becomes a **pure football, gacha-style, on-chain prediction & collectibles app**. Fans predict real World Cup markets on live TxLINE odds; each prediction mints a **premium collectible NFT card** (rarity-tiered, foil, AI player/team art). Winning cards score points; collecting completes **sets/albums**. Everything non-football is removed.

The hook: **your risk becomes your rarity, your call becomes a shareable collectible.** Longshot props (2+ goals, hat-trick) mint rare/legendary cards with unique AI player art — the viral, collect-the-players loop.

## 2. Locked decisions (from brainstorming)

- **Scope:** pure Kickchain. **Remove** MMA, boxing, AI pre-match analysis, WC-champion AI, old onboarding, and the legacy home/sport-hub structure.
- **Navigation:** three tabs — **Matches · Collection · Leaderboard** (+ wallet connect).
- **Card aesthetic:** refined **"Ornate Metal"** direction (Direction A, cleaned up): layered steel frame, angled name-plate, hex rank + odds plates, serial spine, single crisp foil streak. Hero zone holds **AI-generated art** (user provides art styles/samples).
- **Markets (launch):** **POST-SPIKE PIVOT (2026-07-15, hybrid decision)** — the free TxLINE feed has **no player data** (see `2026-07-15-txline-prop-spike-findings.md`). Launch **match-level goal markets** settleable from team goals: **match result (1X2), Over/Under total goals, Both-Teams-To-Score, Team-to-score-2+**. The program's `market_type` is **extensible** so **player props** (anytime scorer, 2+ goals) slot in later once a player-stats data source is added. Card hero art = **team kit/crest/match scene** (not individual players) for now.
- **Rarity:** **odds-driven** base (favourite→Common, longshot→Epic/Legendary) **+ a small random foil-variant roll** for gacha delight. Tiers: Common · Rare · Epic · Legendary.
- **Art model:** a **pool of AI art variants per player/action**, assigned on mint (feasible now; specific arts become chase items). True one-of-one generation is a later upgrade.
- **Sets:** team set (all France markets), matchday set, full **WC26 album**; completing a set unlocks a badge/bonus.
- **NFTs:** **real minting via Metaplex Core** — image = the rendered card, metadata attributes (team/player, market, pick, odds, result, rarity, edition #), art + metadata hosted on Arweave (Irys) or IPFS.
- **Leaderboard:** points from won cards, **weighted by rarity**.

## 3. Architecture overview

Five subsystems (each becomes its own implementation plan):

- **A. App strip-down & shell** — remove non-football code/routes; new 3-tab nav; wallet as a global concern; delete legacy onboarding/AI pipelines/stores.
- **B. Premium UI & card system** — the metal `Card` component (rarity/foil/market variants), the four screens (Matches, Market picker, Collection/album, Leaderboard, mint flow), motion (entrance, foil shimmer, mint reveal).
- **C. On-chain program v2** — extend the Anchor program to support **market types** and **player props**; settlement per market type.
- **D. Crank v2 (ingest + settle)** — pull match + player-prop odds and player goal stats from TxLINE; post markets on-chain; settle by market type.
- **E. NFT minting & art pipeline** — Metaplex Core mint on prediction; render card → image; upload; metadata; rarity assignment; art-variant pool.

Existing v1 assets reused: `solanaLib/` (anchor-free reader/tx pattern), `crank/` (TxLINE client + normalizers), the deployed devnet program (extended, redeployed), the emulator/dev setup.

## 4. On-chain program v2 (subsystem C)

Extend beyond 1X2. New model:

- **Market PDA** (replaces/extends `Match`): keyed by `(fixture_id, market_type, subject_id)`.
  - `market_type: u8` — `0=result(1X2), 1=anytime_scorer, 2=two_plus_goals` (extensible).
  - `subject_id: u64` — `0` for match-level (result); a **TxLINE participant/player id** for player props.
  - `line: u16` — threshold (e.g., 2 for "2+ goals"); `0` where unused.
  - odds snapshot (per selectable outcome), status, result. Crank-writable.
- **Prediction PDA:** `(user, market)`. Fields: pick/selection, odds_at_pick, **rarity: u8** (assigned at submit from odds band + foil roll), settled, won, edition number.
- **Instructions:** `initialize`, `init_market`, `update_market_odds`, `submit_prediction` (computes rarity), `settle_market` (posts result), `settle_prediction`.
- **Settlement logic by market_type:**
  - result: compare `pick` to final 1X2 (as v1).
  - anytime_scorer: won if the player's goals ≥ 1 (from TxLINE player stats).
  - two_plus_goals: won if the player's goals ≥ `line`.
- Rarity derivation (on-chain, deterministic from odds band) + a pseudo-random foil flag (from recent blockhash) — keep simple; the visual tier is driven by `rarity`.

**Open question / risk (must verify early):** does the **TxLINE free tier expose player-prop odds and per-player goal stats**? v1 confirmed 1X2 (`1X2_PARTICIPANT_RESULT`) and match goals (stat keys 1/2). Player scorer markets + per-player goal attribution need verification against the feed (odds market types + scores stat keys per player). **Spike this before committing to player props** — if unavailable on the free tier, launch with result + a synthetic/derived prop, and note it.

## 5. NFT minting & art (subsystem E)

- **Standard:** Metaplex Core (single-account NFT, ~0.003 SOL, shows in wallets, tradeable). cNFT is a later scale option.
- **When:** mint on `submit_prediction` (the card exists immediately as an NFT; result/settlement updates metadata or a companion field). Alternatively mint-on-win — decide in the plan; default mint-on-predict so the collectible is immediate.
- **Image pipeline:** render the card (RN `view-shot` capture, or a server-side renderer for consistency) → PNG → upload (Arweave/Irys or IPFS/nft.storage; devnet demo can use a simple hosted URL) → set as NFT `uri` image.
- **Metadata attributes:** competition, match, market, subject (team/player), pick, odds locked, rarity, result, edition #, verified-on-Solana serial.
- **Art variant pool:** curated AI images per (player/team × action × rarity), stored/hosted; assigned on mint by rarity + randomness so no two look identical and rare arts are chase items. **User provides art styles/samples**; a generation pipeline (or manual batch) produces the pool.
- **Sets:** derived off-chain from a user's owned Prediction/NFT accounts (team/matchday/album completion), with completion badges.

## 6. Premium UI & card system (subsystem B)

- **Card component (`Card`)** — the metal design, props: market_type, subject, pick, odds, rarity, status, art image, edition, serial. Renders rarity frame/foil, hex odds plate, hero art zone, name plate, spine.
- **Screens:**
  - **Matches** — live TxLINE odds list; tap → market picker.
  - **Market picker** — tabs Result / Scorers / Goals; option rows with odds + rarity preview; tap → sign → mint (reveal animation).
  - **Collection / album** — card grid + set completion progress; card detail (flip, share).
  - **Leaderboard** — rarity-weighted points.
- **Motion:** page entrance choreography, foil shimmer on rare cards, a **mint reveal** (pack-open) moment, number roll on odds. Respect reduced-motion.
- **Design system:** dark premium base, gold accent, Oswald condensed display; a small token set (colors, rarity accents, spacing, type scale).

## 7. App strip-down (subsystem A)

- Remove routes/screens: `home/mma/*`, `home/box/*`, football AI analysis (`futbol/new|loading|result`), WC champion (`worldcup-2026/tournament-winner/*`, champion history), old onboarding.
- Remove server AI routes (`app/api/analysis/*`) + `server/` OpenAI pipeline + related stores (mma/box/futbol analysis, champion history, tiers).
- Rebuild tab nav to Matches · Collection · Leaderboard.
- Keep + relocate: wallet, solanaLib, WC2026 fixture data (as needed), the on-chain screens (reworked into the new flow).
- Rename app identity to Kickchain (package name, app.config, splash) — optional but recommended.

## 8. Crank v2 (subsystem D)

- Extend the TxLINE client/normalizers to pull **player-prop odds** and **per-player goal stats** (pending §4 verification).
- Post market PDAs per (fixture, market_type, subject) with odds; settle by market type when TxLINE finalizes.
- Run continuously (was manual in v1) so real matches settle live.

## 9. Build order (recommended)

Demo-critical path first; each stage independently shippable:
1. **A (strip-down)** + **B card component** — the app looks premium and focused (biggest visible win).
2. **Spike §4** — verify TxLINE player-prop data. Decide market scope.
3. **C program v2** (result + confirmed props) → redeploy devnet.
4. **D crank v2** — post/settle new markets.
5. **B screens** wired to on-chain (matches → pick → mint → collection → leaderboard).
6. **E NFT minting** (Metaplex Core) + art pipeline — start with match-result cards, add player art.

Each stage keeps the app working; NFT minting (E) can trail since v1's on-chain records already exist.

## 10. Risks

| Risk | Mitigation |
| --- | --- |
| TxLINE free tier may lack player-prop odds / per-player goal stats | **Spike first** (§4). Fall back to result + derived props; scope player markets to what the feed supports. |
| AI art pipeline (cost, consistency, per-mint generation) | Use a **pre-generated variant pool** assigned on mint (not live per-mint gen). User supplies styles. |
| NFT minting on mobile (RN + Metaplex + upload) | Mint via a **server/crank signer or embedded flow**; render+upload server-side for consistency; devnet first. |
| Scope is large (5 subsystems) | Build in the staged order (§9); each stage ships a working app. Cut player props if the spike fails. |
| Metal card at footify quality needs real art | User provides art styles; layer over the metal frame; procedural fallback exists. |

## 11. Out of scope (for now)

- Real-money staking / payouts (free-to-play, devnet).
- iOS wallet (Android/MWA remains the path).
- Marketplace/trading UI (NFTs are tradeable externally once minted).
- True one-of-one live AI generation per mint (variant pool instead).
