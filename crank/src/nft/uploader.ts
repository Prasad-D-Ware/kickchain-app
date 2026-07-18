import { createHash } from "node:crypto";

export interface Uploader {
  uploadImage(bytes: Buffer, name: string): Promise<string>;
  uploadJson(obj: unknown, name: string): Promise<string>;
}

function sha1(data: Buffer): string {
  return createHash("sha1").update(data).digest("hex");
}

/**
 * MockUploader — no network. Deterministic hash-based fake IPFS uris.
 * Used by default when no PINATA_JWT is configured (local/dev/test).
 */
export class MockUploader implements Uploader {
  async uploadImage(bytes: Buffer, _name: string): Promise<string> {
    return `ipfs://mock/${sha1(bytes)}`;
  }

  async uploadJson(obj: unknown, _name: string): Promise<string> {
    const bytes = Buffer.from(JSON.stringify(obj));
    return `ipfs://mock/${sha1(bytes)}`;
  }
}

// Pinata v3 files API — a single multipart endpoint for any file, compatible
// with modern scoped API keys (the legacy /pinning/* endpoints reject scoped
// keys with NO_SCOPES_FOUND). JSON metadata is uploaded as a .json file.
const PINATA_V3_FILES_URL = "https://uploads.pinata.cloud/v3/files";

/**
 * PinataUploader — real IPFS pinning via Pinata's v3 files API.
 * Requires a Pinata JWT (PINATA_JWT env var), passed as a Bearer token.
 */
export class PinataUploader implements Uploader {
  constructor(private readonly jwt: string) {}

  private async upload(blob: Blob, name: string, kind: string): Promise<string> {
    const form = new FormData();
    form.append("file", blob, name);
    form.append("network", "public");

    const res = await fetch(PINATA_V3_FILES_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.jwt}` },
      body: form,
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(
        `PinataUploader.${kind} failed: ${res.status} ${res.statusText} ${body}`,
      );
    }

    const json = (await res.json()) as { data: { cid: string } };
    return `ipfs://${json.data.cid}`;
  }

  async uploadImage(bytes: Buffer, name: string): Promise<string> {
    const arrayBuffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    ) as ArrayBuffer;
    return this.upload(new Blob([arrayBuffer], { type: "image/png" }), name, "uploadImage");
  }

  async uploadJson(obj: unknown, name: string): Promise<string> {
    const blob = new Blob([JSON.stringify(obj)], { type: "application/json" });
    const fileName = name.endsWith(".json") ? name : `${name}.json`;
    return this.upload(blob, fileName, "uploadJson");
  }
}

/**
 * makeUploader — picks PinataUploader if PINATA_JWT is set in env,
 * otherwise falls back to MockUploader. Logs which was chosen.
 */
export function makeUploader(env: NodeJS.ProcessEnv): Uploader {
  const jwt = env.PINATA_JWT;
  if (jwt) {
    console.log("[uploader] using PinataUploader (PINATA_JWT set)");
    return new PinataUploader(jwt);
  }
  console.log("[uploader] using MockUploader (no PINATA_JWT set)");
  return new MockUploader();
}
