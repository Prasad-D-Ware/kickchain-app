import Storage from "expo-sqlite/kv-store";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { walletAdapter } from "@/solanaLib/walletAdapter";

type State = {
  address: string | null;
  connecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
};

export const useWallet = create<State>()(
  persist(
    (set) => ({
      address: null,
      connecting: false,
      connect: async () => {
        set({ connecting: true });
        try {
          const { address } = await walletAdapter.connect();
          set({ address, connecting: false });
        } catch (e) {
          set({ connecting: false });
          throw e;
        }
      },
      disconnect: () => set({ address: null }),
    }),
    {
      name: "kickchain-wallet-v1",
      storage: createJSONStorage(() => Storage),
      partialize: (s) => ({ address: s.address }),
    }
  )
);
