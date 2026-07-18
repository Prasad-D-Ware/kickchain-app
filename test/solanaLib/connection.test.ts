import { describe, it, expect } from "vitest";
import { KICKCHAIN_PROGRAM_ID, CLUSTER_RPC } from "../../solanaLib/connection";

describe("connection config", () => {
  it("uses devnet and the deployed program id by default", () => {
    expect(CLUSTER_RPC).toContain("devnet");
    expect(KICKCHAIN_PROGRAM_ID.toBase58()).toBe("BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ");
  });
});
