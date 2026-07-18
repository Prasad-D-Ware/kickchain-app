export type Rarity = "common" | "rare" | "epic" | "legendary";

export type ShowcaseCard = {
  rarity: Rarity;
  subject: string;
  market: string;
  odds: string;
  serial: string;
};

export const GITHUB_URL = "https://github.com/Prasad-D-Ware/kickchain-app";
export const DOCS_URL = "https://kickchain.mintlify.app";

export const SHOWCASE: ShowcaseCard[] = [
  { rarity: "legendary", subject: "Morocco Win", market: "Match result", odds: "8.20", serial: "#0008" },
  { rarity: "rare", subject: "Over 2.5", market: "Total goals", odds: "2.35", serial: "#0114" },
  { rarity: "epic", subject: "Japan BTTS", market: "Both score", odds: "4.80", serial: "#0407" },
  { rarity: "common", subject: "Brazil Win", market: "Match result", odds: "1.82", serial: "#0029" },
  { rarity: "legendary", subject: "Korea Win", market: "Match result", odds: "10.40", serial: "#0012" },
  { rarity: "rare", subject: "USA Draw", market: "Match result", odds: "3.10", serial: "#0186" },
  { rarity: "epic", subject: "Under 2.5", market: "Total goals", odds: "5.50", serial: "#0322" },
  { rarity: "common", subject: "France Win", market: "Match result", odds: "1.64", serial: "#0061" },
];

export const LOOP: [string, string, string][] = [
  ["01", "Predict", "Pick a live TxLINE market while the fixture is still moving."],
  ["02", "Mint", "Your call lands on Solana with odds-at-pick, rarity, and edition."],
  ["03", "Collect", "The prediction becomes a metal World Cup card in your album."],
  ["04", "Win", "Settled winners score rarity-weighted leaderboard points."],
];

export const PROVENANCE = ["Odds locked at pick", "Four rarity tiers", "Wallet-owned on Solana"];

export const PILLARS: [string, string, string][] = [
  ["App", "Anchor-free client", "Stays lean for Hermes — no on-chain SDK in the mobile bundle."],
  ["Program", "Markets & predictions", "Records every market and the exact call, on-chain, at pick time."],
  ["Crank", "Metaplex Core mint", "Turns settled state into IPFS metadata and a wallet-owned asset."],
];

export const RARITY_LEGEND: { rarity: Rarity; label: string; band: string; points: string }[] = [
  { rarity: "common", label: "Common", band: "odds < 2.00", points: "×1" },
  { rarity: "rare", label: "Rare", band: "2.00 – 3.49", points: "×2" },
  { rarity: "epic", label: "Epic", band: "3.50 – 6.99", points: "×3" },
  { rarity: "legendary", label: "Legendary", band: "7.00 +", points: "×5" },
];

export const RARITY_ACCENT: Record<Rarity, string> = {
  common: "#9aa6bd",
  rare: "#5b9bff",
  epic: "#a78bff",
  legendary: "#f2c14e",
};

/** Diagonal frame gradient per rarity (matches the mobile app's metal frames). */
export const RARITY_FRAME: Record<Rarity, string> = {
  legendary: "linear-gradient(135deg, #f8e6b0, #7d5f21 55%, #f2c14e)",
  epic: "linear-gradient(135deg, #c0adff, #5a38c8 55%, #171124)",
  rare: "linear-gradient(135deg, #9fc4ff, #2f6bd6 55%, #0e1830)",
  common: "linear-gradient(135deg, #8a94a8, #3a4150 55%, #151923)",
};
