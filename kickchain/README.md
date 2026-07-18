# Kickchain Anchor program

On-chain program for Kickchain (World Cup prediction stickers). Stores live TxLINE match
data on-chain and records/settles user predictions. Plan 1 of 3 — see
`../docs/superpowers/plans/2026-07-12-kickchain-anchor-program.md`.

## Accounts
- **Config** (`[b"config"]`) — admin/crank authority.
- **Match** (`[b"match", fixture_id_le]`) — odds snapshot, status, final result. Crank-writable.
- **Prediction** (`[b"prediction", user, match]`) — pick, odds-at-pick, settled/won.

## Instructions
`initialize`, `init_match`, `update_match_odds`, `submit_prediction`, `settle_match`,
`settle_prediction`. Encodings: pick/result `1=home,2=draw,3=away`; status
`0=scheduled,1=live,2=final`; odds = decimal × 1000 (`u32`).

## Toolchain (IMPORTANT — non-obvious)

This repo requires a **modern** Solana/Anchor toolchain. The default `anchor` 0.31.1 pins
Solana 2.1.0 (rustc 1.79), which **cannot** compile current crates.io deps that need
`edition2024`. Use **Anchor 1.1.2 + the Solana stable channel (rustc ≥1.89)**.

```bash
# PATH (cargo + solana bins are not on the login PATH here)
export PATH="$HOME/.cargo/bin:$HOME/.local/share/solana/install/active_release/bin:$PATH"

# Solana on the stable channel (rustc 1.89, platform-tools v1.54)
agave-install init stable

# Anchor 1.1.2. NOTE: the avm proxy (`anchor`) may report 0.31.1; call the binary directly:
ANCHOR=~/.avm/bin/anchor-1.1.2
$ANCHOR --version   # -> anchor-cli 1.1.2
```

- `programs/kickchain/Cargo.toml` uses `anchor-lang = "1.1.2"`.
- `package.json` uses `@coral-xyz/anchor` `^0.32.1` (latest JS client; reads the new IDL spec).
- If you hit an `edition2024` error, delete `Cargo.lock` and rebuild so deps re-resolve
  against the 1.1.2 tree.

## Build & test

Anchor 1.x defaults its test validator to `surfpool` (not installed here). Run the bundled
`solana-test-validator` and skip anchor's:

```bash
export PATH="$HOME/.cargo/bin:$HOME/.local/share/solana/install/active_release/bin:$PATH"
ANCHOR=~/.avm/bin/anchor-1.1.2
cd kickchain
npm install

# terminal 1 — local validator
solana-test-validator -r --quiet --ledger /tmp/kickchain-ledger

# terminal 2 — fund wallet, then run tests against the running validator
solana airdrop 100 --url http://127.0.0.1:8899
$ANCHOR test --skip-local-validator
```

Expected: program deploys and all 8 tests pass.

## Devnet deploy

```bash
solana config set --url devnet && solana airdrop 2
$ANCHOR build
$ANCHOR deploy --provider.cluster devnet   # prints the devnet Program Id
```

Record the devnet Program Id into `../crank/.env` (`KICKCHAIN_PROGRAM_ID`) for Plan 2.
Current localnet/keypair Program Id: `BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ`.
