import { describe, it, expect } from "vitest";
import { matchIdToFixtureId, fixtureIdToMatchId, TRACKED } from "../../solanaLib/fixtureMap";

describe("fixtureMap", () => {
  it("round-trips a tracked mapping", () => {
    const fid = matchIdToFixtureId("wc-sf-fra-esp");
    expect(fid).toBe(18237038);
    expect(fixtureIdToMatchId(18237038)).toBe("wc-sf-fra-esp");
  });
  it("returns null for unknown ids", () => {
    expect(matchIdToFixtureId("nope")).toBeNull();
    expect(fixtureIdToMatchId(123)).toBeNull();
  });
  it("tracks the real WC fixtures with team labels", () => {
    expect(TRACKED.every((t) => t.home && t.away && t.fixtureId > 0)).toBe(true);
  });
});
