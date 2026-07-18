import { describe, it, expect } from "vitest";
import { deriveSets } from "../../components/collection/sets";

describe("deriveSets", () => {
  it("returns empty sets when no predictions provided", () => {
    const result = deriveSets([]);
    expect(result).toHaveLength(3); // 2 team sets + 1 album set

    // Team sets should have 0 owned
    const francespain = result.find(s => s.key === "fixture-18237038");
    expect(francespain).toBeDefined();
    expect(francespain?.owned).toBe(0);
    expect(francespain?.total).toBe(3);
    expect(francespain?.complete).toBe(false);

    const englandargentina = result.find(s => s.key === "fixture-18241006");
    expect(englandargentina).toBeDefined();
    expect(englandargentina?.owned).toBe(0);
    expect(englandargentina?.total).toBe(3);
    expect(englandargentina?.complete).toBe(false);

    // WC26 album should have 0 owned
    const album = result.find(s => s.key === "wc26-album");
    expect(album).toBeDefined();
    expect(album?.owned).toBe(0);
    expect(album?.total).toBe(6); // 2 fixtures × 3 markets
    expect(album?.complete).toBe(false);
  });

  it("marks a team set complete when all 3 markets are owned", () => {
    const predictions = [
      { fixtureId: 18237038, marketType: 0 }, // result
      { fixtureId: 18237038, marketType: 1 }, // over_under
      { fixtureId: 18237038, marketType: 2 }, // btts
    ];

    const result = deriveSets(predictions);
    const francespain = result.find(s => s.key === "fixture-18237038");

    expect(francespain?.owned).toBe(3);
    expect(francespain?.total).toBe(3);
    expect(francespain?.complete).toBe(true);
  });

  it("reflects partial ownership in team set", () => {
    const predictions = [
      { fixtureId: 18237038, marketType: 0 }, // result
      { fixtureId: 18237038, marketType: 1 }, // over_under
    ];

    const result = deriveSets(predictions);
    const francespain = result.find(s => s.key === "fixture-18237038");

    expect(francespain?.owned).toBe(2);
    expect(francespain?.total).toBe(3);
    expect(francespain?.complete).toBe(false);
  });

  it("updates WC26 album owned count with distinct fixture×market combinations", () => {
    const predictions = [
      { fixtureId: 18237038, marketType: 0 },
      { fixtureId: 18237038, marketType: 1 },
      { fixtureId: 18241006, marketType: 0 },
    ];

    const result = deriveSets(predictions);
    const album = result.find(s => s.key === "wc26-album");

    expect(album?.owned).toBe(3); // 3 distinct fixture×market combinations
    expect(album?.total).toBe(6);
    expect(album?.complete).toBe(false);
  });

  it("marks WC26 album complete when all predictions are owned", () => {
    const predictions = [
      { fixtureId: 18237038, marketType: 0 },
      { fixtureId: 18237038, marketType: 1 },
      { fixtureId: 18237038, marketType: 2 },
      { fixtureId: 18241006, marketType: 0 },
      { fixtureId: 18241006, marketType: 1 },
      { fixtureId: 18241006, marketType: 2 },
    ];

    const result = deriveSets(predictions);
    const album = result.find(s => s.key === "wc26-album");

    expect(album?.owned).toBe(6);
    expect(album?.total).toBe(6);
    expect(album?.complete).toBe(true);
  });

  it("ignores duplicate predictions (counts distinct fixture×market)", () => {
    const predictions = [
      { fixtureId: 18237038, marketType: 0 },
      { fixtureId: 18237038, marketType: 0 }, // duplicate
      { fixtureId: 18237038, marketType: 1 },
    ];

    const result = deriveSets(predictions);
    const francespain = result.find(s => s.key === "fixture-18237038");
    const album = result.find(s => s.key === "wc26-album");

    expect(francespain?.owned).toBe(2); // only 2 distinct markets
    expect(album?.owned).toBe(2);
  });

  it("ignores predictions for untracked fixtures", () => {
    const predictions = [
      { fixtureId: 18237038, marketType: 0 },
      { fixtureId: 99999999, marketType: 0 }, // untracked fixture
    ];

    const result = deriveSets(predictions);
    const album = result.find(s => s.key === "wc26-album");

    expect(album?.owned).toBe(1); // only 1 tracked prediction
    expect(album?.total).toBe(6);
  });

  it("returns team sets with correct labels", () => {
    const result = deriveSets([]);

    const francespain = result.find(s => s.key === "fixture-18237038");
    expect(francespain?.label).toBe("France v Spain");

    const englandargentina = result.find(s => s.key === "fixture-18241006");
    expect(englandargentina?.label).toBe("England v Argentina");

    const album = result.find(s => s.key === "wc26-album");
    expect(album?.label).toBe("World Cup 2026");
  });
});
