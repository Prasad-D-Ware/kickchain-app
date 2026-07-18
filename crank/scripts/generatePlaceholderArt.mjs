// Generates rarity-labelled placeholder PNGs used by the art pool until real
// art is dropped into crank/art/placeholder. Run: node scripts/generatePlaceholderArt.mjs
import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, "..", "art", "placeholder");

const WIDTH = 512;
const HEIGHT = 640;

const RARITIES = {
  common: "#6b7280",
  rare: "#2563eb",
  epic: "#7c3aed",
  legendary: "#d97706",
};

function svgFor(label, color) {
  return `<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="${color}" />
    <rect x="16" y="16" width="${WIDTH - 32}" height="${HEIGHT - 32}" fill="none" stroke="white" stroke-width="4" stroke-opacity="0.6" />
    <text x="50%" y="46%" font-family="sans-serif" font-size="40" fill="white" text-anchor="middle" font-weight="bold">KICKCHAIN</text>
    <text x="50%" y="56%" font-family="sans-serif" font-size="56" fill="white" text-anchor="middle" font-weight="bold">${label.toUpperCase()}</text>
  </svg>`;
}

async function main() {
  for (const [rarity, color] of Object.entries(RARITIES)) {
    const svg = svgFor(rarity, color);
    const outFile = path.join(OUT_DIR, `${rarity}.png`);
    await sharp(Buffer.from(svg)).png().toFile(outFile);
    console.log(`wrote ${outFile}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
