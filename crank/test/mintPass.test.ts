import { describe, it, expect, beforeEach, vi } from "vitest";
import { PublicKey } from "@solana/web3.js";
import { runMintPassOnce, type MintDeps } from "../src/nft/mintPass";
import type { MarketView, PredictionView } from "../src/chain/kickchainClientV2";
import type { CardData } from "../src/nft/renderCard";

const addr = (fill: number) => new PublicKey(Buffer.alloc(32, fill & 0xff));

function fakeMarket(): MarketView {
  return {
    fixtureId: 1,
    marketType: 0,
    subjectId: 0,
    line: 0,
    kickoffTs: 0,
    status: 2,
    odds: [2421, 3420, 3395],
    result: 2,
    mintCount: 2,
    address: addr(10),
  };
}

function fakePrediction(fill: number, edition: number): PredictionView {
  return {
    address: addr(fill),
    user: addr(200 + fill),
    market: addr(10),
    fixtureId: 1,
    marketType: 0,
    pick: 2,
    settled: true,
    won: true,
    oddsAtPick: 3395,
    rarity: 1,
    edition,
  };
}

function fakeChain(predictions: PredictionView[]) {
  return {
    getMarket: async () => fakeMarket(),
    getMarketPredictions: async () => predictions,
  };
}

class FakeLedger {
  private entries = new Map<string, string>();
  has(pred: string): boolean {
    return this.entries.has(pred);
  }
  get(pred: string): string | undefined {
    return this.entries.get(pred);
  }
  put(pred: string, assetId: string): void {
    this.entries.set(pred, assetId);
  }
  size(): number {
    return this.entries.size;
  }
}

describe("runMintPassOnce", () => {
  let ledger: FakeLedger;
  let mintCalls: { name: string; uri: string; owner: string }[];
  let deps: MintDeps;
  let predictions: PredictionView[];

  beforeEach(() => {
    ledger = new FakeLedger();
    mintCalls = [];
    predictions = [fakePrediction(20, 1), fakePrediction(21, 2)];

    deps = {
      chain: fakeChain(predictions) as any,
      uploader: {
        uploadImage: async () => "ipfs://mock/image",
        uploadJson: async () => "ipfs://mock/json",
      },
      minter: {
        mint: async (args: { name: string; uri: string; owner: string }) => {
          mintCalls.push(args);
          return `asset-${mintCalls.length}`;
        },
      },
      ledger: ledger as any,
      render: async (_c: CardData) => Buffer.from("png"),
      fixtures: {
        1: { home: "France", away: "Spain", round: "Semi-final" },
      },
    };
  });

  const trackedMarkets = [
    { marketType: 0, subjectId: 0 },
    { marketType: 1, subjectId: 0 },
    { marketType: 2, subjectId: 0 },
  ];

  it("mints one Core asset per un-minted prediction", async () => {
    const report = await runMintPassOnce(deps, [1], trackedMarkets);

    expect(report.minted).toHaveLength(2);
    expect(mintCalls).toHaveLength(2);
    expect(mintCalls[0].owner).toBe(predictions[0].user.toBase58());
    expect(ledger.size()).toBe(2);
  });

  it("does not double-mint on a second pass (idempotent)", async () => {
    await runMintPassOnce(deps, [1], trackedMarkets);
    const second = await runMintPassOnce(deps, [1], trackedMarkets);

    expect(second.minted).toHaveLength(0);
    expect(mintCalls).toHaveLength(2);
    expect(ledger.size()).toBe(2);
  });

  it("isolates a per-prediction failure: one prediction throws, the rest still mint", async () => {
    const failingOwner = predictions[0].user.toBase58();
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    deps.minter = {
      mint: async (args: { name: string; uri: string; owner: string }) => {
        if (args.owner === failingOwner) {
          throw new Error("simulated mint failure");
        }
        mintCalls.push(args);
        return `asset-${mintCalls.length}`;
      },
    };

    const report = await runMintPassOnce(deps, [1], trackedMarkets);

    const failingAddr = predictions[0].address.toBase58();
    const succeedingAddr = predictions[1].address.toBase58();

    expect(report.minted).toHaveLength(1);
    expect(report.minted[0].prediction).toBe(succeedingAddr);
    expect(ledger.has(succeedingAddr)).toBe(true);
    expect(ledger.has(failingAddr)).toBe(false);
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.stringContaining(failingAddr),
      expect.any(Error)
    );

    consoleErrorSpy.mockRestore();
  });
});
