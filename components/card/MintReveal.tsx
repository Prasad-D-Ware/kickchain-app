import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Card, type CardProps } from "@/components/card/Card";
import { rarityTheme } from "@/components/card/rarity";
import { kc } from "@/theme/kickchain";

// A brief "pack-open" reveal shown after a prediction is minted on-chain.
// The card scales + fades in, a foil streak sweeps across it, and a headline
// confirms the mint. Reduced-motion shows the card immediately, no animation.
export function MintReveal({
  card,
  onViewCollection,
  onClose,
}: {
  card: CardProps;
  onViewCollection: () => void;
  onClose: () => void;
}) {
  const reduce = useReducedMotion();
  const accent = rarityTheme(card.rarity).accent;

  const scale = useSharedValue(reduce ? 1 : 0.7);
  const opacity = useSharedValue(reduce ? 1 : 0);
  const sweep = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    opacity.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.quad) });
    scale.value = withSequence(
      withTiming(1.06, { duration: 320, easing: Easing.out(Easing.back(1.4)) }),
      withTiming(1, { duration: 160 })
    );
    sweep.value = withDelay(
      280,
      withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, false)
    );
  }, [reduce, opacity, scale, sweep]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));
  const sweepStyle = useAnimatedStyle(() => ({
    opacity: sweep.value > 0 && sweep.value < 1 ? 0.9 : 0,
    transform: [{ translateX: -220 + sweep.value * 440 }, { rotate: "18deg" }],
  }));

  return (
    <View style={styles.overlay}>
      <Text style={[styles.eyebrow, { color: accent }]}>PACK OPENED</Text>
      <Text style={styles.title}>Card minted</Text>

      <Animated.View style={[styles.cardWrap, cardStyle]}>
        <Card {...card} />
        <Animated.View style={[styles.sweep, sweepStyle]} pointerEvents="none">
          <LinearGradient
            colors={["transparent", "rgba(255,255,255,0.55)", "transparent"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </Animated.View>

      <Text style={styles.caption}>◆ On-chain NFT minted to your wallet</Text>

      <Pressable style={[styles.primary, { backgroundColor: accent }]} onPress={onViewCollection}>
        <Text style={styles.primaryText}>View my collection</Text>
      </Pressable>
      <Pressable style={styles.secondary} onPress={onClose}>
        <Text style={styles.secondaryText}>Keep predicting</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute", top: 0, right: 0, bottom: 0, left: 0,
    backgroundColor: "rgba(6,7,12,0.97)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    zIndex: 50,
  },
  eyebrow: { fontFamily: "Oswald", fontSize: 12, fontWeight: "700", letterSpacing: 4, marginBottom: 6 },
  title: { fontFamily: "Oswald", color: kc.text, fontSize: 30, fontWeight: "700", letterSpacing: 1, marginBottom: 22 },
  cardWrap: { width: "78%", overflow: "hidden", borderRadius: 20 },
  sweep: { position: "absolute", top: -40, bottom: -40, width: 90 },
  caption: { color: kc.textMuted, fontSize: 12.5, letterSpacing: 0.5, marginTop: 22, marginBottom: 26 },
  primary: { alignSelf: "stretch", alignItems: "center", paddingVertical: 14, borderRadius: 14 },
  primaryText: { color: "#161514", fontSize: 15, fontWeight: "700", letterSpacing: 0.3 },
  secondary: { alignSelf: "stretch", alignItems: "center", paddingVertical: 12, marginTop: 8 },
  secondaryText: { color: kc.textMuted, fontSize: 13.5, fontWeight: "600" },
});
