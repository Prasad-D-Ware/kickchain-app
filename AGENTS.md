# Agent guide — Kickchain

On-chain World Cup prediction collectibles on Solana. An **Expo Router** mobile app
with **Zustand** state; predictions and collectible cards live on-chain.

## Layout

- `app/` — Expo Router screens: Matches (live TxLINE odds), market picker, Collection, Leaderboard.
- `components/card/` — the metal collectible `Card`, rarity system, mint reveal, card detail.
- `solanaLib/` — **anchor-free** on-chain clients (manual DataView decode + hand-built
  instructions from IDL discriminators) and the Mobile Wallet Adapter wallet flow. Do NOT
  reintroduce `@coral-xyz/anchor` in the app runtime — its borsh coder crashes on Hermes.
- `kickchain/` — the Anchor program (markets, predictions, rarity + edition on-chain).
- `crank/` — Node/tsx: TxLINE ingest, on-chain market posting/settling, and the NFT mint
  pipeline (render card → IPFS upload → Metaplex Core mint). Tests via `vitest`.

## Conventions

- Design tokens in `theme/kickchain.ts` (`kc`); rarity bands/weights in `components/card/rarity.ts`
  (mirrored in `crank/src/nft/rarity.ts` — keep them identical).
- Program id (devnet): `BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ`.
- Secrets (`PINATA_JWT`, wallet keys) live in gitignored `crank/.env` / `~/.config/solana` — never commit.
