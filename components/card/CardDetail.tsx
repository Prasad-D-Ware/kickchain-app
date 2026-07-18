import { useRef, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Card, type CardProps } from "@/components/card/Card";
import { rarityTheme } from "@/components/card/rarity";
import { kc } from "@/theme/kickchain";

const PROGRAM = "BjWd1Wg2uHxSohdutYyQFZhWXZx3oZcYfyyN22DmwQLQ";

// Full-screen card view: tap to flip (front = card, back = on-chain attributes),
// with a Share action (image capture -> share sheet, text fallback).
export function CardDetail({ card, onClose }: { card: CardProps; onClose: () => void }) {
  const reduce = useReducedMotion();
  const accent = rarityTheme(card.rarity).accent;
  const flip = useSharedValue(0);
  const [flipped, setFlipped] = useState(false);
  const shotRef = useRef<View>(null);

  const toggle = () => {
    const next = flipped ? 0 : 1;
    flip.value = reduce ? next : withTiming(next, { duration: 460 });
    setFlipped(!flipped);
  };

  const frontStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(flip.value, [0, 1], [0, 180])}deg` }],
    backfaceVisibility: "hidden",
    opacity: flip.value < 0.5 ? 1 : 0,
  }));
  const backStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(flip.value, [0, 1], [180, 360])}deg` }],
    backfaceVisibility: "hidden",
    opacity: flip.value < 0.5 ? 0 : 1,
  }));

  const share = async () => {
    // Image capture + native share sheet require the ExpoSharing / RNViewShot
    // native modules, which aren't in every dev build. Load them lazily and
    // fall back to a text share (X intent) when they're unavailable.
    try {
      const { captureRef } = await import("react-native-view-shot");
      const Sharing = await import("expo-sharing");
      const uri = await captureRef(shotRef, { format: "png", quality: 1 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "Share your Kickchain card" });
        return;
      }
    } catch {
      // fall through to text share
    }
    Linking.openURL(
      `https://x.com/intent/tweet?text=${encodeURIComponent(
        `I minted a ${card.rarity.toUpperCase()} ${card.subject} card on @Kickchain — my World Cup call, on-chain. ⚽`
      )}`
    ).catch(() => {});
  };

  const odds = (card.oddsX1000 / 1000).toFixed(2);

  return (
    <View style={styles.overlay}>
      <Pressable style={styles.close} onPress={onClose} hitSlop={12}>
        <Text style={styles.closeText}>✕</Text>
      </Pressable>

      <Pressable ref={shotRef} collapsable={false} style={styles.stage} onPress={toggle}>
        <Animated.View style={[styles.face, frontStyle]}>
          <Card {...card} />
        </Animated.View>

        <Animated.View style={[styles.face, styles.back, backStyle]}>
          <Text style={[styles.backEyebrow, { color: accent }]}>ON-CHAIN CARD</Text>
          <Text style={styles.backTitle}>{card.subject.toUpperCase()}</Text>
          <Attr label="Market" value={card.marketLabel} />
          <Attr label="Your call" value={card.subject} />
          <Attr label="Match" value={card.betLabel.replace(/^My call · /i, "")} />
          <Attr label="Odds" value={odds} />
          <Attr label="Rarity" value={card.rarity.toUpperCase()} accent={accent} />
          {card.edition != null ? <Attr label="Edition" value={`#${card.edition}`} /> : null}
          <Attr label="Status" value={card.status.toUpperCase()} />
          <Attr label="Serial" value={card.serialShort} />
          <Pressable
            onPress={() => Linking.openURL(`https://explorer.solana.com/address/${PROGRAM}?cluster=devnet`).catch(() => {})}
            style={styles.link}
          >
            <Text style={[styles.linkText, { color: accent }]}>◆ Verified on Solana · view program ↗</Text>
          </Pressable>
        </Animated.View>
      </Pressable>

      <Text style={styles.hint}>Tap the card to flip</Text>

      <Pressable style={[styles.shareBtn, { backgroundColor: accent }]} onPress={share}>
        <Text style={styles.shareText}>Share card</Text>
      </Pressable>
    </View>
  );
}

function Attr({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <View style={styles.attr}>
      <Text style={styles.attrLabel}>{label.toUpperCase()}</Text>
      <Text style={[styles.attrValue, accent ? { color: accent } : null]} numberOfLines={1}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute", top: 0, right: 0, bottom: 0, left: 0,
    backgroundColor: "rgba(6,7,12,0.98)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 34,
    zIndex: 60,
  },
  close: { position: "absolute", top: 54, right: 24, width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  closeText: { color: kc.textMuted, fontSize: 22, fontWeight: "600" },
  stage: { width: "82%", aspectRatio: 0.72 },
  face: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  back: {
    backgroundColor: kc.surface,
    borderColor: kc.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 20,
    justifyContent: "center",
    gap: 2,
  },
  backEyebrow: { fontFamily: "Oswald", fontSize: 11, fontWeight: "700", letterSpacing: 3, marginBottom: 4 },
  backTitle: { fontFamily: "Oswald", color: kc.text, fontSize: 26, fontWeight: "700", letterSpacing: 1, marginBottom: 12 },
  attr: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 6, borderBottomColor: "rgba(255,255,255,0.06)", borderBottomWidth: 1, gap: 12 },
  attrLabel: { color: kc.textMuted, fontSize: 10, letterSpacing: 1.5 },
  attrValue: { color: kc.text, fontSize: 12.5, fontWeight: "600", flexShrink: 1, textAlign: "right" },
  link: { marginTop: 14 },
  linkText: { fontSize: 12, fontWeight: "700", letterSpacing: 0.5 },
  hint: { color: kc.textMuted, fontSize: 12, marginTop: 20, opacity: 0.7 },
  shareBtn: { alignSelf: "stretch", alignItems: "center", paddingVertical: 14, borderRadius: 14, marginTop: 18 },
  shareText: { color: "#161514", fontSize: 15, fontWeight: "700" },
});
