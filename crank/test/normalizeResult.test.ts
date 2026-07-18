import { describe, it, expect } from "vitest";
import { deriveResult } from "../src/txline/normalizeResult";

const fin = { action: "game_finalised", statusId: 100, ts: 10 };

describe("deriveResult", () => {
  it("returns null when no finalised record exists", () => {
    expect(deriveResult([{ ...fin, action: "update", statusId: 5, participant1IsHome: true, participant1Goals: 1, participant2Goals: 0 }])).toBeNull();
  });

  it("home win when participant1 is home and scores more", () => {
    expect(deriveResult([{ ...fin, participant1IsHome: true, participant1Goals: 2, participant2Goals: 1 }])).toBe(1);
  });

  it("away win when participant1 is home and scores fewer", () => {
    expect(deriveResult([{ ...fin, participant1IsHome: true, participant1Goals: 0, participant2Goals: 2 }])).toBe(3);
  });

  it("draw regardless of home/away flag", () => {
    expect(deriveResult([{ ...fin, participant1IsHome: false, participant1Goals: 1, participant2Goals: 1 }])).toBe(2);
  });

  it("maps correctly when participant1 is the away side", () => {
    // participant1 is away and scores more -> away win (3)
    expect(deriveResult([{ ...fin, participant1IsHome: false, participant1Goals: 3, participant2Goals: 1 }])).toBe(3);
  });
});
