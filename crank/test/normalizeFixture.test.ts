import { describe, it, expect } from "vitest";
import { toMatchInit } from "../src/txline/normalizeFixture";

describe("toMatchInit", () => {
  it("uses Participant1IsHome to order home/away", () => {
    expect(
      toMatchInit({ FixtureId: 99, StartTime: 1900000000, Participant1: "Brazil", Participant2: "Spain", Participant1IsHome: true })
    ).toEqual({ fixtureId: 99, kickoffTs: 1900000000, home: "Brazil", away: "Spain" });
  });

  it("swaps when Participant1 is the away side", () => {
    expect(
      toMatchInit({ FixtureId: 99, StartTime: 1900000000, Participant1: "Brazil", Participant2: "Spain", Participant1IsHome: false })
    ).toEqual({ fixtureId: 99, kickoffTs: 1900000000, home: "Spain", away: "Brazil" });
  });
});
