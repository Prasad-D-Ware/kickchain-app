# Kickchain

**On-chain World Cup prediction collectibles on Solana.** Predict a live World Cup
market, mint your call as a rarity-tiered NFT card, complete sets, and climb a
rarity-weighted leaderboard. Odds are live from **TxODDS TxLINE**; cards are real
**Metaplex Core** NFTs on Solana devnet.

Submission for the TxODDS × Solana "World Cup" hackathon (Superteam Earn) —
Consumer & Fan Experiences.

## The loop

1. **Predict** — pick a market (match result, over/under, both-teams-to-score) on
   live TxLINE odds.
2. **Mint** — your call is minted on-chain as a collectible card. Longer odds pull
   rarer cards (common → rare → epic → legendary).
3. **Collect** — complete a match's set of markets and fill the WC26 album.
4. **Win** — settled winning cards score rarity-weighted points on the leaderboard.

## Structure

| Path | What |
|---|---|
| `app/` | Expo Router screens — Matches, market picker, Collection, Leaderboard |
| `components/card/` | The metal collectible `Card`, rarity system, mint reveal, card detail |
| `solanaLib/` | Anchor-free on-chain clients (decode + hand-built instructions), wallet adapter (MWA) |
| `kickchain/` | Anchor program (markets, predictions, rarity + edition on-chain) |
| `crank/` | TxLINE ingest + on-chain market posting/settling + the NFT mint pipeline (render → IPFS → Metaplex Core) |
| `docs/` | Design specs and build plans |

## Stack

Expo SDK 56 · React Native · expo-router · Solana web3.js · Mobile Wallet Adapter ·
Anchor (program) · Metaplex Core (mint) · Pinata/IPFS (art + metadata) · TxODDS TxLINE.

## Program

Devnet program id: `BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ`

## Running the app

```bash
bun install          # or npm install
npx expo prebuild    # generates android/ (gitignored) for the dev client
npx expo run:android # dev client — a wallet app is needed to sign (not Expo Go)
```

The crank + scripts live in `crank/` (Node/tsx). Copy `crank/.env.example` and set
`PINATA_JWT` for wallet-visible NFT art.
