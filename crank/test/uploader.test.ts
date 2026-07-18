import { describe, it, expect } from "vitest";
import { MockUploader, makeUploader } from "../src/nft/uploader";

describe("uploader", () => {
  it("MockUploader returns deterministic ipfs uris", async () => {
    const u = new MockUploader();
    const a = await u.uploadImage(Buffer.from("hello"), "a.png");
    const b = await u.uploadImage(Buffer.from("hello"), "a.png");
    expect(a).toBe(b);
    expect(a.startsWith("ipfs://")).toBe(true);
  });
  it("makeUploader falls back to Mock without PINATA_JWT", () => {
    expect(makeUploader({}).constructor.name).toBe("MockUploader");
  });
});
