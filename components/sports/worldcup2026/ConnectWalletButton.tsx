import { Pressable, StyleSheet } from "react-native";
import { Text } from "@/components/ui/Text";
import { useBrandColors } from "@/theme/colors";
import { useWallet } from "@/stores/useWallet";

export function ConnectWalletButton() {
  const brand = useBrandColors();
  const address = useWallet((s) => s.address);
  const connecting = useWallet((s) => s.connecting);
  const connect = useWallet((s) => s.connect);
  const disconnect = useWallet((s) => s.disconnect);

  const label = connecting
    ? "Connecting…"
    : address
      ? `${address.slice(0, 4)}…${address.slice(-4)}`
      : "Connect wallet";

  return (
    <Pressable
      onPress={() => (address ? disconnect() : connect().catch(() => {}))}
      style={[styles.btn, { backgroundColor: brand.accent }]}
    >
      <Text type="default" weight="semibold" style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
  },
  label: { color: "#fff" },
});
