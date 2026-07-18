import { describe, it, expect } from "vitest";
import { buildCardSvg, renderCardPng } from "../src/nft/renderCard";

const card = {
  name: "France v Spain",
  subject: "France",
  marketLabel: "RESULT",
  betLabel: "France",
  oddsX1000: 2421,
  rarity: "rare" as const,
  edition: 1,
  serialShort: "0001",
  artPngPath: "crank/art/placeholder/rare.png",
};

describe("renderCard", () => {
  it("SVG embeds the key card fields", () => {
    const svg = buildCardSvg(card);
    expect(svg).toContain("2.42"); // odds formatted
    expect(svg).toContain("France");
    expect(svg).toContain("RARE"); // rarity label
    expect(svg).toContain("0001"); // serial
  });

  it("rasterizes to a non-empty PNG", async () => {
    const png = await renderCardPng(card);
    expect(png.length).toBeGreaterThan(1000);
    expect(png.subarray(1, 4).toString()).toBe("PNG"); // PNG signature
  });
});
