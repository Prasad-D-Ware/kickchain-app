import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PATH = path.join(__dirname, "..", "..", "state", "minted.json");

/**
 * MintLedger — durable idempotency guard for the mint pass. Maps a prediction
 * pubkey (base58 string) to the minted Core asset id, backed by a JSON file
 * so a re-run of the crank (or a crash mid-pass) never double-mints.
 */
export class MintLedger {
  private readonly filePath: string;
  private entries: Record<string, string>;

  constructor(filePath: string = DEFAULT_PATH) {
    this.filePath = filePath;
    this.entries = this.load();
  }

  private load(): Record<string, string> {
    if (!existsSync(this.filePath)) return {};
    try {
      const raw = readFileSync(this.filePath, "utf-8");
      return JSON.parse(raw) as Record<string, string>;
    } catch {
      return {};
    }
  }

  private persist(): void {
    const dir = path.dirname(this.filePath);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(this.filePath, JSON.stringify(this.entries, null, 2));
  }

  has(pred: string): boolean {
    return Object.prototype.hasOwnProperty.call(this.entries, pred);
  }

  get(pred: string): string | undefined {
    return this.entries[pred];
  }

  put(pred: string, assetId: string): void {
    this.entries[pred] = assetId;
    this.persist();
  }
}
