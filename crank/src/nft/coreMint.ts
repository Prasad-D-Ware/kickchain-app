import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { mplCore, create } from "@metaplex-foundation/mpl-core";
import { generateSigner, keypairIdentity, publicKey } from "@metaplex-foundation/umi";

export interface CoreMinter {
  mint(args: { name: string; uri: string; owner: string }): Promise<string /* assetId */>;
}

/**
 * makeCoreMinter — builds a Metaplex Core minter backed by Umi.
 * The crank authority (authoritySecret) is the payer + identity for the
 * mint transaction; the minted asset is owned by args.owner. This is
 * independent of our Anchor program — it just creates a standalone Core
 * asset.
 */
export function makeCoreMinter(rpcUrl: string, authoritySecret: number[]): CoreMinter {
  const umi = createUmi(rpcUrl).use(mplCore());
  const authorityKeypair = umi.eddsa.createKeypairFromSecretKey(
    Uint8Array.from(authoritySecret),
  );
  umi.use(keypairIdentity(authorityKeypair));

  return {
    async mint({ name, uri, owner }): Promise<string> {
      const asset = generateSigner(umi);
      await create(umi, {
        asset,
        name,
        uri,
        owner: publicKey(owner),
      }).sendAndConfirm(umi);
      return asset.publicKey.toString();
    },
  };
}
