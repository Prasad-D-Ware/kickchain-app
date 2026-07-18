import { useCallback, useEffect, useState } from "react";
import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PublicKey } from "@solana/web3.js";
import { kc } from "@/theme/kickchain";
import { TRACKED, teamFlag, type TrackedFixture } from "@/solanaLib/fixtureMap";
import { KickchainReader, MARKET_RESULT } from "@/solanaLib/reader";
import { cardArt } from "@/components/card/cardArt";
import { useWallet } from "@/stores/useWallet";

const MARKETS_PER_MATCH = 3;
const ALBUM_TOTAL = TRACKED.length * MARKETS_PER_MATCH;

// Each match gets a rarity "tier" for its banner art + glow — the Final is the
// legendary pull, everything else the epic. Not decoration: it signals stakes.
function tierFor(round: string) {
  const isFinal = /final/i.test(round) && !/third/i.test(round);
  return isFinal
    ? { art: cardArt("legendary"), glow: kc.gold, label: "THE FINAL" }
    : { art: cardArt("epic"), glow: "#a874ff", label: round.toUpperCase() };
}

export default function MatchesScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const address = useWallet((s) => s.address);
  const [odds, setOdds] = useState<Record<number, [number, number, number] | null>>({});
  const [minted, setMinted] = useState<Record<number, number>>({});

  useEffect(() => {
    const r = new KickchainReader();
    TRACKED.forEach((t) => {
      r.getMarket(t.fixtureId, MARKET_RESULT, 0)
        .then((m) => setOdds((o) => ({ ...o, [t.fixtureId]: m ? m.odds : null })))
        .catch(() => {});
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!address) {
        setMinted({});
        return;
      }
      let active = true;
      new KickchainReader()
        .getUserPredictions(new PublicKey(address))
        .then((preds) => {
          if (!active) return;
          const counts: Record<number, number> = {};
          for (const p of preds) counts[p.fixtureId] = (counts[p.fixtureId] ?? 0) + 1;
          setMinted(counts);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [address])
  );

  const trackedIds = new Set(TRACKED.map((t) => t.fixtureId));
  const collected = Math.min(
    ALBUM_TOTAL,
    Object.entries(minted).reduce((a, [fx, n]) => (trackedIds.has(Number(fx)) ? a + n : a), 0)
  );

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 90 }]}>
        <Text style={styles.title}>Matchday</Text>
        <View style={styles.headRow}>
          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE · TxLINE</Text>
          </View>
          <Text style={styles.sub}>Predict a market, pull a card.</Text>
        </View>

        {TRACKED.map((t, i) => (
          <MatchPack
            key={t.fixtureId}
            fixture={t}
            odds={odds[t.fixtureId]}
            minted={minted[t.fixtureId] ?? 0}
            featured={i === 0}
            onPress={() => router.push(`/(tabs)/matches/${t.fixtureId}` as Href)}
          />
        ))}

        {address ? (
          <Pressable style={styles.album} onPress={() => router.push("/(tabs)/collection" as Href)}>
            <View style={styles.albumTop}>
              <Text style={styles.albumLabel}>WC26 ALBUM</Text>
              <Text style={styles.albumCount}>{collected}<Text style={styles.albumTotal}> / {ALBUM_TOTAL}</Text></Text>
            </View>
            <View style={styles.albumBar}>
              <View style={[styles.albumFill, { width: `${Math.min(100, (collected / ALBUM_TOTAL) * 100)}%` }]} />
            </View>
          </Pressable>
        ) : null}

        <Text style={styles.footer}>Live odds by TxODDS TxLINE · cards minted as Metaplex Core NFTs on Solana</Text>
      </ScrollView>
    </View>
  );
}

function MatchPack({
  fixture: t,
  odds,
  minted,
  featured,
  onPress,
}: {
  fixture: TrackedFixture;
  odds: [number, number, number] | null | undefined;
  minted: number;
  featured: boolean;
  onPress: () => void;
}) {
  const tier = tierFor(t.round);
  const o = odds ?? [0, 0, 0];
  const live = o.some((v) => v > 0);
  const favIdx = live ? o.reduce((best, v, i) => (v > 0 && (o[best] === 0 || v < o[best]) ? i : best), 0) : -1;

  // holographic sweep — a slow foil streak across the featured pack (delight)
  const reduce = useReducedMotion();
  const sweep = useSharedValue(0);
  useEffect(() => {
    if (reduce || !featured) return;
    sweep.value = withDelay(600, withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.quad) }), -1, false));
  }, [reduce, featured, sweep]);
  const sweepStyle = useAnimatedStyle(() => ({
    opacity: sweep.value > 0.02 && sweep.value < 0.98 ? 0.5 : 0,
    transform: [{ translateX: -260 + sweep.value * 620 }, { rotate: "20deg" }],
  }));

  return (
    <Pressable onPress={onPress} style={[styles.packWrap, { shadowColor: tier.glow }]}>
      <View style={[styles.pack, { borderColor: tier.glow }, featured && styles.packFeatured]}>
        <ImageBackground source={tier.art} style={styles.packArt} imageStyle={styles.packImg}>
          {/* legibility scrim */}
          <LinearGradient
            colors={["rgba(7,8,14,0.15)", "rgba(7,8,14,0.55)", "rgba(7,8,14,0.96)"]}
            locations={[0, 0.45, 1]}
            style={StyleSheet.absoluteFill}
          />
          {featured ? (
            <Animated.View style={[styles.sweep, sweepStyle]} pointerEvents="none">
              <LinearGradient
                colors={["transparent", "rgba(255,255,255,0.45)", "transparent"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          ) : null}

          {/* top ribbon */}
          <View style={styles.packHead}>
            <View style={[styles.ribbon, { backgroundColor: tier.glow }]}>
              <Text style={styles.ribbonText}>{featured ? "★ " : ""}{tier.label}</Text>
            </View>
            <Text style={styles.packDate}>{t.date}</Text>
          </View>

          {/* body */}
          <View style={styles.packBody}>
            <Text style={styles.teams}>{teamFlag(t.home)} {t.home}</Text>
            <Text style={styles.vs}>vs</Text>
            <Text style={styles.teams}>{t.away} {teamFlag(t.away)}</Text>

            <View style={styles.odds}>
              {["1", "X", "2"].map((lab, j) => {
                const isFav = j === favIdx;
                return (
                  <View key={j} style={[styles.chip, isFav && { borderColor: tier.glow }]}>
                    <Text style={styles.chipLabel}>{lab}</Text>
                    <Text style={[styles.chipOdds, isFav && { color: tier.glow }]}>{o[j] ? (o[j] / 1000).toFixed(2) : "—"}</Text>
                  </View>
                );
              })}
            </View>

            <View style={styles.packFoot}>
              <View style={styles.pips}>
                {Array.from({ length: MARKETS_PER_MATCH }).map((_, k) => (
                  <View key={k} style={[styles.pip, k < minted && { backgroundColor: tier.glow, borderColor: tier.glow }]} />
                ))}
                <Text style={styles.pipsLabel}>{minted > 0 ? `${minted}/${MARKETS_PER_MATCH} pulled` : "3 to pull"}</Text>
              </View>
              <Text style={[styles.cta, { color: tier.glow }]}>PREDICT & MINT ›</Text>
            </View>
          </View>
        </ImageBackground>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: kc.bg },
  content: { paddingHorizontal: 16 },

  title: { color: kc.text, fontFamily: "Oswald", fontSize: 36, fontWeight: "700", letterSpacing: 0.5 },
  headRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6, marginBottom: 18 },
  livePill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(57,214,198,0.12)", borderColor: "rgba(57,214,198,0.4)", borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: kc.teal },
  liveText: { color: kc.teal, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  sub: { color: kc.textMuted, fontSize: 13, lineHeight: 18, flexShrink: 1 },

  packWrap: {
    marginBottom: 16,
    borderRadius: 20,
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  pack: { borderRadius: 20, borderWidth: 1, overflow: "hidden", backgroundColor: kc.surface },
  packFeatured: { borderWidth: 1.5 },
  packArt: { height: 260, justifyContent: "space-between" },
  packImg: { resizeMode: "cover" },
  sweep: { position: "absolute", top: -60, bottom: -60, width: 110 },

  packHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 14 },
  ribbon: { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  ribbonText: { color: "#0a0b12", fontFamily: "Oswald", fontSize: 11, fontWeight: "700", letterSpacing: 1.5 },
  packDate: { color: kc.text, fontSize: 12, fontWeight: "600", letterSpacing: 0.5, textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 4 },

  packBody: { paddingHorizontal: 16, paddingBottom: 15 },
  teams: { color: "#fff", fontFamily: "Oswald", fontSize: 26, fontWeight: "700", letterSpacing: 0.3, lineHeight: 30, textShadowColor: "rgba(0,0,0,0.5)", textShadowRadius: 6 },
  vs: { color: kc.textMuted, fontSize: 13, fontWeight: "600", marginVertical: 1 },

  odds: { flexDirection: "row", gap: 8, marginTop: 12 },
  chip: { flex: 1, alignItems: "center", backgroundColor: "rgba(10,11,18,0.72)", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)", borderRadius: 11, paddingVertical: 8 },
  chipLabel: { color: kc.textMuted, fontSize: 9, letterSpacing: 2 },
  chipOdds: { color: "#fff", fontFamily: "Oswald", fontSize: 18, fontWeight: "700", marginTop: 2 },

  packFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 13 },
  pips: { flexDirection: "row", alignItems: "center", gap: 5 },
  pip: { width: 8, height: 8, borderRadius: 4, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.5)", backgroundColor: "transparent" },
  pipsLabel: { color: "#cbd2e2", fontSize: 10.5, letterSpacing: 0.5, marginLeft: 5, fontWeight: "600" },
  cta: { fontFamily: "Oswald", fontSize: 13, fontWeight: "700", letterSpacing: 0.8 },

  album: { backgroundColor: kc.surfaceAlt, borderColor: kc.border, borderWidth: 1, borderRadius: kc.radius.md, padding: 14, marginTop: 4 },
  albumTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 9 },
  albumLabel: { color: kc.textMuted, fontSize: 11, fontWeight: "700", letterSpacing: 2 },
  albumCount: { color: kc.gold, fontFamily: "Oswald", fontSize: 18, fontWeight: "700" },
  albumTotal: { color: kc.textMuted, fontSize: 13, fontWeight: "600" },
  albumBar: { height: 6, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden" },
  albumFill: { height: "100%", backgroundColor: kc.gold, borderRadius: 4 },

  footer: { color: kc.textMuted, fontSize: 10.5, letterSpacing: 0.2, lineHeight: 15, marginTop: 20, opacity: 0.65 },
});
