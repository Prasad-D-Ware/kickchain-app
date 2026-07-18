# Kickchain v2 — Phase 3: Program v2 (market types + rarity/edition)

**Goal:** Generalize the on-chain program from 1X2-only to arbitrary **match-level markets** (result, over/under, BTTS, team-2+) with **rarity** and **edition** on each prediction, keeping `market_type` extensible for player props later. Redeploy to devnet.

**Approach:** Replace `Match` with a generic `Market` PDA keyed by `(fixture_id, market_type, subject_id)`; store up to 3 selection odds. The crank computes the winning selection index off-chain (it has team goals) and posts it; the program stays market-agnostic (settles `pick == result`).

## Global Constraints
- Devnet-only. Anchor 1.1.2 (`~/.avm/bin/anchor-1.1.2`), Solana stable channel (`agave-install init stable`), `solana-test-validator --skip-local-validator` for tests (see `kickchain/README.md`).
- Odds = decimal × 1000 (u32). Selection index: `pick: u8` (0,1,2). `result: u8` = winning index, 255 = unset.
- market_type: `0=result(1X2)`, `1=over_under`, `2=btts`, `3=team_2plus` (extensible; `10+` reserved for player props).
- `line: u16` = threshold in tenths (2.5 goals → 25); 0 where unused. subject_id: 0 for match-level, team id (participant id) for team-specific.
- Rarity band from odds (matches app `components/card/rarity.ts`): `<2000` 0 common, `2000-3499` 1 rare, `3500-6999` 2 epic, `>=7000` 3 legendary.

## Data model
- **Config** (`[b"config"]`): admin. (unchanged)
- **Market** (`[b"market", fixture_id_le, market_type, subject_id_le]`): `fixture_id u64, market_type u8, subject_id u64, line u16, kickoff_ts i64, status u8, odds [u32;3], result u8, mint_count u32, bump u8`.
- **Prediction** (`[b"prediction", user, market.key()]`): `user Pubkey, market Pubkey, fixture_id u64, market_type u8, pick u8, odds_at_pick u32, rarity u8, edition u32, settled bool, won bool, bump u8`.

## Instructions
- `initialize` — Config (unchanged).
- `init_market(fixture_id, market_type, subject_id, line, kickoff_ts, odds:[u32;3])` — crank-only; status=0, result=255, mint_count=0.
- `update_market_odds(fixture_id, market_type, subject_id, status, odds:[u32;3])` — crank-only.
- `submit_prediction(fixture_id, market_type, subject_id, pick)` — user; require status==0 & pick<3 & odds[pick]>0; snapshot `odds_at_pick=odds[pick]`, `rarity=rarity_from_odds(odds_at_pick)`, `edition = (market.mint_count += 1)`.
- `settle_market(fixture_id, market_type, subject_id, result_index)` — crank-only; require result_index<3; set result, status=2.
- `settle_prediction(fixture_id, market_type, subject_id)` — permissionless; require market final & !settled; `won = pick == market.result`.

## Tasks
1. **Program rewrite** (`kickchain/programs/kickchain/src/lib.rs`) — Market/Prediction structs, 6 instructions, rarity helper, errors. Anchor TS tests (`tests/kickchain.ts`) covering: init_market, update_odds, submit (rarity+edition), settle_market, settle_prediction win/lose, reject-on-live. Build + all tests pass.
2. **Redeploy devnet** — `solana program deploy` (same program id BjWd…). Re-init Config. Copy new IDL to `crank/idl/kickchain.json` + `solanaLib/kickchainIdl.json`.
3. **Update anchor-free clients** — `solanaLib/reader.ts` (decode new Market/Prediction layouts + discriminators from IDL), `solanaLib/predictionTx.ts` (submit_prediction new args + accounts), `crank/src/chain/kickchainClient.ts` (init_market/update/settle with new signature). Update PDA seeds (market seed).
4. **Seed demo markets** — crank script posts the current WC fixtures' markets (1X2 + O/U 2.5 + BTTS) on-chain so the app has data.

## Verification
- Anchor tests green (Task 1). Devnet program shows updated (Task 2). Node live-read decodes a posted Market + a submitted Prediction with rarity/edition (Task 3). App Collection reads new predictions (later).

## Risks
- Layout change breaks v1 accounts → acceptable (devnet, regenerate demo data).
- `odds:[u32;3]` array in Anchor IDL / anchor-free decode — verify fixed-array borsh (12 bytes, no length prefix).
