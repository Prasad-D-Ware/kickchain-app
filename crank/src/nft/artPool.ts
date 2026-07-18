import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Rarity } from "./rarity";

export interface ArtRef {
  file: string;
  variant: number;
}

interface Manifest {
  byRarity: Record<Rarity, string[]>;
  overrides: Record<string, string[]>;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MANIFEST_PATH = path.join(__dirname, "..", "..", "art", "manifest.json");

let cachedManifest: Manifest | null = null;

function loadManifest(): Manifest {
  if (!cachedManifest) {
    const raw = readFileSync(MANIFEST_PATH, "utf-8");
    cachedManifest = JSON.parse(raw) as Manifest;
  }
  return cachedManifest;
}

// Small FNV-1a hash — deterministic, no external deps.
function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function assignArt(opts: {
  marketType: number;
  rarity: Rarity;
  subjectId: number;
  seed: string;
}): ArtRef {
  const manifest = loadManifest();
  const overrideKey = `${opts.marketType}:${opts.rarity}`;
  const candidates = manifest.overrides[overrideKey] ?? manifest.byRarity[opts.rarity];
  const index = fnv1a(opts.seed) % candidates.length;
  return { file: candidates[index], variant: index };
}
