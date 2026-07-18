# Kickchain — Live World Cup Prediction Stickers — Design Spec

**Project name:** Kickchain (rebrand of the existing Oddswell / `sports-analysis-ai` app)
**Feed / sponsor tech:** TxODDS **TxLINE** live football API on Solana. Contact/access channel: https://t.me/TxLINEChat
**Date:** 2026-07-12
**Target:** TxODDS × Solana "World Cup" Hackathon (Superteam Earn), $50K / 3 tracks
**Track:** Consumer & Fan Experiences
**Deadline:** 2026-07-19 (~7 days from spec date)
**Status:** Approved design — pending TxODDS feed credentials

---

## 1. Goal & eligibility

Reframe the existing Oddswell mobile app (Expo / React Native AI sports-prediction app)
into a World Cup fan companion that satisfies the hackathon's three hard requirements:

1. **Uses the TxODDS live football API** — real-time odds/scores for WC 2026 fixtures.
2. **Puts live data on-chain** — a crank posts TxODDS odds snapshots + final results into
   Solana accounts. This is the hackathon's explicit thesis ("a proving ground for live
   data on-chain").
3. **Is a genuine fan experience** — users make AI-assisted predictions, mint them as
   on-chain collectible **stickers**, and winning predictions settle into **trophy
   stickers** in an on-chain album with a leaderboard.

Reuses ~80% of existing app: football result UI, Poisson + market numeric engine, AI
pipeline (repurposed to narrate live odds movement), WC2026 fixture data.

## 2. Product mechanic

- User browses **live matches** (TxODDS feed) in the app.
- User makes a prediction (1X2) on a fixture, AI explains the current odds and movement.
- The prediction is **minted on-chain** as a **sticker**, stamped with the live odds at
  prediction time (a "Prediction PDA").
- When the match ends, the crank posts the TxODDS **final result** on-chain; the program
  **settles** the prediction. A correct prediction is marked `won` and becomes a
  collectible **trophy sticker**.
- The app renders the user's **on-chain sticker album** and a **leaderboard** (points /
  streaks).

No real money. Devnet only. This also avoids gambling/regulatory framing.

## 3. Architecture — 4 components

### 3.1 TxODDS ingest service (server, new, small)
- Connects to the TxODDS live football API; normalizes odds + scores + final results for
  WC26 fixtures into an internal shape.
- **Feed adapter with mock/replay mode**: an interface with two implementations —
  `RealTxOddsFeed` (live credentials) and `MockTxOddsFeed` (recorded/replayed fixtures).
  Selected by env var. Lets the full on-chain loop be built and demoed before credentials
  arrive; flip one switch when they land.
- Feeds both (a) the app live UI and (b) the on-chain crank.

### 3.2 `oddswell` Anchor program (Solana devnet, new)
Three account types:
- **Match PDA** (per fixture): fixture id, kickoff, current odds snapshot, status, final
  result. Writable **only by the crank authority**. ← the "live data on-chain" surface.
- **Prediction PDA** (per user + match): picked outcome, odds at prediction time,
  `settled` and `won` flags.
- **Sticker**: on settlement, a winning Prediction is marked `won`; the app renders it as
  a collectible. Optional real cNFT / Metaplex Core "trophy" mint is a **stretch goal**,
  not core.

Instructions (minimum): `init_match`, `update_match_odds` (crank), `submit_prediction`
(user-signed), `settle_match` (crank posts result + settles predictions).

### 3.3 Crank / oracle poster (server, authority keypair, new)
- On a timer, pushes TxODDS odds snapshots + final results into Match PDAs.
- The heartbeat of the demo; the mechanism that makes "live data on-chain" literal.

### 3.4 Mobile app changes (existing app)
- **Wallet adapter** abstraction: `MWA` transport on Android, **Phantom deep-link** on
  iOS (for quick testing). Same app code; platform selects transport.
- **Live matches screen** — TxODDS feed (odds/scores).
- **Predict flow** → build + sign `submit_prediction` tx.
- **Sticker album** + **leaderboard** — read on-chain state.
- Reuse existing football result UI, Poisson engine, and AI pipeline (now narrating live
  odds movement rather than pre-match research).

## 4. Data flow

```
TxODDS API → ingest server ─┬─→ app live UI (odds/scores)
                            └─→ crank → Match PDA (odds + final result on-chain)
User predicts → signs tx → Prediction PDA
Match ends → crank settle_match → program marks won
App reads chain → sticker album + leaderboard
```

## 5. Scope cuts (YAGNI — protect the deadline)

- **Devnet only**, no mainnet, no real money.
- **Android-first** for MWA; iOS via Phantom deep-link for testing; iOS read-only fallback
  acceptable if wallet-connect slips.
- **Football only** — MMA/boxing untouched or hidden for the submission build.
- Stickers = on-chain PDA state rendered as art in-app; **real cNFT mint is a stretch goal**.
- Reuse existing AI pipeline — **build no new AI**.
- Demo focuses on a **handful of live/replayable fixtures**, not all 104 in UI.

## 6. The deliverable that wins — demo video

On camera, verifiable on a Solana explorer at every step:
1. A WC match (live or replayed TxODDS feed).
2. A prediction **minted on-chain before kickoff**.
3. The crank posts the live result; the sticker **settles into a trophy** on a correct call.

This single loop is exactly what judges said they want: live data proven on-chain in a real
product.

## 7. Critical-path risks

| Risk | Mitigation |
| --- | --- |
| **TxODDS credentials** (longest lead time, currently unheld) | Request today; build against `MockTxOddsFeed` in parallel; env-switch to real feed on arrival. |
| iOS wallet-connect fragility | Wallet adapter abstraction; Android-first; iOS deep-link for testing only. |
| Anchor program + crank scope | Keep to 4 instructions, 2 user-facing account types; stickers = PDA state, cNFT deferred. |
| Time | Football-only, devnet-only, reuse existing UI/AI/engine. |

## 8. Rough sequencing (~7 days)

1. **Day 1** — Secure TxODDS access request; scaffold `MockTxOddsFeed` + ingest normalizer;
   scaffold Anchor program accounts + instructions on devnet.
2. **Day 2–3** — Finish Anchor program (`submit_prediction`, `settle_match`); crank posting
   odds + results to Match PDAs against the mock feed.
3. **Day 3–4** — Wallet adapter + live matches screen + predict/sign flow in the app.
4. **Day 5** — Sticker album + leaderboard from on-chain reads; wire AI odds-narration.
5. **Day 6** — Swap in real TxODDS feed if credentials arrived; end-to-end polish.
6. **Day 7** — Record demo video; write Superteam submission; buffer.

## 9. Out of scope

- Mainnet deployment, token/staking, real payouts.
- MMA/boxing changes.
- Supporting all 104 fixtures in polished UI.
- Real cNFT minting (stretch only).

## Appendix A: TxLINE access (self-serve, no request needed)

Access to the free World Cup tier is self-serve via a guest account — no email/Telegram
request required. Use the **devnet** hosts (matches our devnet-only scope; airdrop SOL for
gas). The crank service (Plan 2) runs this flow with the authority wallet and holds the
resulting `apiToken`.

1. **Guest JWT:** `POST https://txline-dev.txodds.com/auth/guest/start` (no auth, empty
   body) → `{ "token": "<jwt>" }`.
2. **On-chain subscribe:** call the TxLINE Solana program `subscribe` from the authority
   wallet with `SERVICE_LEVEL_ID = 1` or `12` (World Cup / Intl Friendlies free tier, no
   TxL purchase), `SELECTED_LEAGUES = []`; needs only SOL for gas. Capture `txSig`.
3. **Activate API token:** `POST https://txline-dev.txodds.com/api/token/activate`,
   header `Authorization: Bearer <jwt>`, body `{ txSig, walletSignature, leagues: [] }`
   where `walletSignature` = base64 of the wallet's `signMessage` over `` `${txSig}::${jwt}` ``
   (double colon for empty leagues) → `{ "token": "<apiToken>" }`.
4. **Data requests:** `/api/` endpoints (fixtures, odds, scores) with headers
   `Authorization: Bearer <jwt>` and `X-Api-Token: <apiToken>`. Renew the guest JWT on 401.

Mainnet equivalents drop the `-dev`: `https://txline.txodds.com/...`. Keep RPC, program id,
auth host, and API host on the **same network** throughout. Support channel (questions only):
https://t.me/TxLINEChat. Docs: https://txline-docs.txodds.com/documentation/quickstart

Implication: no mock-feed auth is needed — we can hit the real devnet feed from day one. The
`MockTxLineFeed` adapter in Plan 2 is retained only for offline/replay testing and demo
determinism, not as an access workaround.
