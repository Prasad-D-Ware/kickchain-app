import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import type { Rarity } from "./rarity";

/** Data required to render a single metal card. */
export interface CardData {
  name: string;
  subject: string;
  marketLabel: string;
  betLabel: string;
  oddsX1000: number;
  rarity: Rarity;
  edition: number;
  serialShort: string;
  artPngPath: string;
  flag?: string;
}

// Brand tokens mirrored from theme/kickchain.ts (kept here to avoid a
// cross-package/React Native import in this Node-only renderer).
const kc = {
  bg: "#0a0b12",
  surface: "#12151f",
  border: "rgba(255,255,255,0.08)",
  text: "#eef1f8",
  textMuted: "#9aa3ba",
  gold: "#f2c14e",
};

const CARD_W = 1024;
const CARD_H = 1280;

// Rarity accent/frame colors mirrored from components/card/rarity.ts
// (rarityTheme). Duplicated here rather than imported to keep this
// Node-only renderer free of React Native / app-layer dependencies.
const RARITY_ACCENTS: Record<Rarity, { accent: string; frame: string }> = {
  common: { accent: "#9aa6bd", frame: "#3a4150" },
  rare: { accent: "#5b9bff", frame: "#2f6bd6" },
  epic: { accent: "#a78bff", frame: "#7c4dff" },
  legendary: { accent: "#f2c14e", frame: "#f8e6b0" },
};

function formatOdds(oddsX1000: number): string {
  return (oddsX1000 / 1000).toFixed(2);
}

function escapeXml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Resolve artPngPath whether the process cwd is the repo root or `crank/`. */
function resolveArtPath(artPngPath: string): string {
  if (path.isAbsolute(artPngPath)) return artPngPath;

  const fromCwd = path.resolve(process.cwd(), artPngPath);
  if (existsSync(fromCwd)) return fromCwd;

  // If running with cwd already inside crank/ and the path still carries a
  // leading "crank/" segment, strip it and retry.
  const stripped = artPngPath.replace(/^crank\//, "");
  const strippedFromCwd = path.resolve(process.cwd(), stripped);
  if (existsSync(strippedFromCwd)) return strippedFromCwd;

  return fromCwd;
}

function loadArtDataUri(artPngPath: string): string {
  const resolved = resolveArtPath(artPngPath);
  const bytes = readFileSync(resolved);
  return `data:image/png;base64,${bytes.toString("base64")}`;
}

/**
 * Build the SVG for a metal card matching the in-app rarity theme.
 * Pure — no I/O other than reading the referenced art file into a data URI.
 */
export function buildCardSvg(c: CardData): string {
  const theme = RARITY_ACCENTS[c.rarity];
  const rarityLabel = c.rarity.toUpperCase();
  const oddsLabel = formatOdds(c.oddsX1000);
  const artDataUri = loadArtDataUri(c.artPngPath);

  const heroX = 64;
  const heroY = 96;
  const heroW = CARD_W - heroX * 2;
  const heroH = 640;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_H}" viewBox="0 0 ${CARD_W} ${CARD_H}">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${kc.surface}" />
      <stop offset="100%" stop-color="${kc.bg}" />
    </linearGradient>
    <clipPath id="heroClip">
      <rect x="${heroX}" y="${heroY}" width="${heroW}" height="${heroH}" rx="24" />
    </clipPath>
  </defs>

  <rect x="0" y="0" width="${CARD_W}" height="${CARD_H}" rx="40" fill="url(#bgGrad)" />

  <rect x="20" y="20" width="${CARD_W - 40}" height="${CARD_H - 40}" rx="32"
        fill="none" stroke="${theme.frame}" stroke-width="6" />
  <rect x="34" y="34" width="${CARD_W - 68}" height="${CARD_H - 68}" rx="26"
        fill="none" stroke="${theme.accent}" stroke-width="2" stroke-opacity="0.6" />

  <g clip-path="url(#heroClip)">
    <rect x="${heroX}" y="${heroY}" width="${heroW}" height="${heroH}" fill="${kc.surface}" />
    <image x="${heroX}" y="${heroY}" width="${heroW}" height="${heroH}"
           href="${artDataUri}" preserveAspectRatio="xMidYMid slice" />
  </g>
  <rect x="${heroX}" y="${heroY}" width="${heroW}" height="${heroH}" rx="24"
        fill="none" stroke="${theme.accent}" stroke-width="3" />

  <!-- Rarity label -->
  <text x="${CARD_W / 2}" y="${heroY - 32}" text-anchor="middle"
        font-family="sans-serif" font-weight="700" font-size="30" letter-spacing="6"
        fill="${theme.accent}">${escapeXml(rarityLabel)}</text>

  <!-- Name plate -->
  <rect x="64" y="${heroY + heroH + 32}" width="${CARD_W - 128}" height="96" rx="16"
        fill="${kc.surface}" stroke="${kc.border}" stroke-width="2" />
  <text x="${CARD_W / 2}" y="${heroY + heroH + 88}" text-anchor="middle"
        font-family="sans-serif" font-weight="700" font-size="40"
        fill="${kc.text}">${escapeXml(c.name)}</text>

  <!-- Subject / bet plate -->
  <text x="${CARD_W / 2}" y="${heroY + heroH + 152}" text-anchor="middle"
        font-family="sans-serif" font-weight="500" font-size="28"
        fill="${kc.textMuted}">${escapeXml(c.marketLabel)} · ${escapeXml(c.betLabel)}</text>

  <!-- Odds plate -->
  <rect x="${CARD_W / 2 - 140}" y="${heroY + heroH + 184}" width="280" height="100" rx="20"
        fill="${kc.bg}" stroke="${theme.accent}" stroke-width="3" />
  <text x="${CARD_W / 2}" y="${heroY + heroH + 250}" text-anchor="middle"
        font-family="sans-serif" font-weight="800" font-size="56"
        fill="${kc.gold}">${escapeXml(oddsLabel)}</text>

  <!-- Subject name -->
  <text x="${CARD_W / 2}" y="${heroY + heroH + 320}" text-anchor="middle"
        font-family="sans-serif" font-weight="600" font-size="30"
        fill="${kc.text}">${escapeXml(c.subject)}</text>

  <!-- Serial spine -->
  <text x="${CARD_W - 48}" y="${CARD_H - 40}" text-anchor="end"
        font-family="monospace" font-weight="400" font-size="24" letter-spacing="2"
        fill="${kc.textMuted}">#${escapeXml(c.serialShort)} · ED ${c.edition}</text>
</svg>`;
}

/** Rasterize a card to a PNG buffer via sharp. */
export async function renderCardPng(c: CardData): Promise<Buffer> {
  const svg = buildCardSvg(c);
  return sharp(Buffer.from(svg)).png().toBuffer();
}
