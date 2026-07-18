import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Kickchain } from "../target/types/kickchain";
import { assert } from "chai";

describe("kickchain v2 (markets)", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.Kickchain as Program<Kickchain>;
  const me = provider.wallet.publicKey;
  // unique fixture ids per run (so devnet accounts don't collide on re-runs)
  const B = Math.floor(Date.now() / 1000) % 1_000_000;
  const F1 = B, F2 = B + 1, F3 = B + 2;

  const marketPda = (fixtureId: number, marketType: number, subjectId: number) =>
    anchor.web3.PublicKey.findProgramAddressSync(
      [
        Buffer.from("market"),
        new anchor.BN(fixtureId).toArrayLike(Buffer, "le", 8),
        Buffer.from([marketType]),
        new anchor.BN(subjectId).toArrayLike(Buffer, "le", 8),
      ],
      program.programId
    )[0];
  const predictionPda = (market: anchor.web3.PublicKey) =>
    anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("prediction"), me.toBuffer(), market.toBuffer()],
      program.programId
    )[0];

  it("ensures config exists", async () => {
    try {
      await program.methods.initialize().accounts({}).rpc();
    } catch {
      // config already initialized (e.g. on devnet from a prior deploy) — fine
    }
  });

  it("crank inits a 1X2 market and updates odds to live", async () => {
    const mkt = marketPda(F1, 0, 0);
    await program.methods
      .initMarket(new anchor.BN(F1), 0, new anchor.BN(0), 0, new anchor.BN(1_800_000_000), [2500, 3200, 2800])
      .accounts({ market: mkt })
      .rpc();
    let m = await program.account.market.fetch(mkt);
    assert.equal(m.marketType, 0);
    assert.equal(m.odds[0], 2500);
    assert.equal(m.result, 255);
    assert.equal(m.status, 0);

    await program.methods.updateMarketOdds(new anchor.BN(F1), 0, new anchor.BN(0), 1, [2100, 3400, 3100]).accounts({ market: mkt }).rpc();
    m = await program.account.market.fetch(mkt);
    assert.equal(m.status, 1);
    assert.equal(m.odds[0], 2100);
  });

  it("user submits a prediction — snapshots odds, rarity, edition", async () => {
    const mkt = marketPda(F2, 0, 0);
    await program.methods
      .initMarket(new anchor.BN(F2), 0, new anchor.BN(0), 0, new anchor.BN(1_900_000_000), [8000, 4000, 1500])
      .accounts({ market: mkt })
      .rpc();
    await program.methods
      .submitPrediction(new anchor.BN(F2), 0, new anchor.BN(0), 0)
      .accounts({ market: mkt, prediction: predictionPda(mkt) })
      .rpc();
    const p = await program.account.prediction.fetch(predictionPda(mkt));
    assert.equal(p.pick, 0);
    assert.equal(p.oddsAtPick, 8000);
    assert.equal(p.rarity, 3); // legendary (odds 8.0)
    assert.equal(p.edition, 1);
    assert.equal(p.settled, false);
  });

  it("rejects prediction on a live market", async () => {
    const mkt = marketPda(F1, 0, 0);
    try {
      await program.methods
        .submitPrediction(new anchor.BN(F1), 0, new anchor.BN(0), 0)
        .accounts({ market: mkt, prediction: predictionPda(mkt) })
        .rpc();
      assert.fail("should have thrown");
    } catch (e) {
      assert.include(e.toString(), "MarketNotOpen");
    }
  });

  it("crank settles the market and the prediction wins", async () => {
    const mkt = marketPda(F2, 0, 0);
    await program.methods.settleMarket(new anchor.BN(F2), 0, new anchor.BN(0), 0).accounts({ market: mkt }).rpc();
    const m = await program.account.market.fetch(mkt);
    assert.equal(m.status, 2);
    assert.equal(m.result, 0);

    await program.methods
      .settlePrediction(new anchor.BN(F2), 0, new anchor.BN(0))
      .accounts({ market: mkt, prediction: predictionPda(mkt) })
      .rpc();
    const p = await program.account.prediction.fetch(predictionPda(mkt));
    assert.equal(p.settled, true);
    assert.equal(p.won, true);
  });

  it("supports an over/under market (2 selections)", async () => {
    const mkt = marketPda(F3, 1, 0);
    // market_type 1, line 25 (2.5 goals), odds [over, under, unused]
    await program.methods
      .initMarket(new anchor.BN(F3), 1, new anchor.BN(0), 25, new anchor.BN(1_900_000_000), [1900, 1900, 0])
      .accounts({ market: mkt })
      .rpc();
    await program.methods
      .submitPrediction(new anchor.BN(F3), 1, new anchor.BN(0), 1)
      .accounts({ market: mkt, prediction: predictionPda(mkt) })
      .rpc(); // pick under
    await program.methods.settleMarket(new anchor.BN(F3), 1, new anchor.BN(0), 0).accounts({ market: mkt }).rpc(); // over won
    await program.methods
      .settlePrediction(new anchor.BN(F3), 1, new anchor.BN(0))
      .accounts({ market: mkt, prediction: predictionPda(mkt) })
      .rpc();
    const p = await program.account.prediction.fetch(predictionPda(mkt));
    assert.equal(p.settled, true);
    assert.equal(p.won, false); // picked under, over won
    assert.equal(p.marketType, 1);
  });
});
