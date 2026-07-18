import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PublicKey } from "@solana/web3.js";
import { Card, type CardProps } from "@/components/card/Card";
import { CardDetail } from "@/components/card/CardDetail";
import { RARITY, rarityTheme } from "@/components/card/rarity";
import { kc } from "@/theme/kickchain";
import { useWallet } from "@/stores/useWallet";
import {
  KickchainReader,
  type PredictionView,
  MARKET_RESULT,
  MARKET_OVER_UNDER,
  MARKET_BTTS,
} from "@/solanaLib/reader";
import { fixtureMeta, teamFlag } from "@/solanaLib/fixtureMap";
import { deriveSets, type SetProgress } from "@/components/collection/sets";
import { ConnectWalletButton } from "@/components/sports/worldcup2026/ConnectWalletButton";

// Sample cards shown before a wallet is connected (preview of the collectible system).
const SAMPLES: CardProps[] = [
  { marketLabel: "Match result · full time", subject: "France", betLabel: "My call · Home win vs Spain", oddsX1000: 2420, rarity: "rare", status: "won", flag: "🇫🇷", serialShort: "9Bps…s7K2 · #18237038", competitionLine: "World Cup 2026 · Semi-final" },
  { marketLabel: "Over / Under · 3.5 goals", subject: "Over 3.5", betLabel: "My call · France vs Spain", oddsX1000: 4500, rarity: "epic", status: "pending", flag: "⚽", serialShort: "9Bps…s7K2 · #18237038", competitionLine: "World Cup 2026 · Semi-final" },
  { marketLabel: "Correct score", subject: "France 3–1", betLabel: "My call · France vs Spain", oddsX1000: 12000, rarity: "legendary", status: "pending", flag: "🏆", serialShort: "9Bps…s7K2 · #18237038", competitionLine: "World Cup 2026 · Semi-final" },
  { marketLabel: "Both teams to score", subject: "BTTS · No", betLabel: "My call · England vs Argentina", oddsX1000: 1800, rarity: "common", status: "live", flag: "🥅", serialShort: "9Bps…s7K2 · #18241006", competitionLine: "World Cup 2026 · Semi-final" },
];

function toCard(p: PredictionView): CardProps {
  const meta = fixtureMeta(p.fixtureId);
  const home = meta?.home ?? "";
  const away = meta?.away ?? "";
  const match = home && away ? `${home} vs ${away}` : `Fixture ${p.fixtureId}`;

  let marketLabel = "Match result · full time";
  let subject = "";
  let flag = "⚽";
  if (p.marketType === MARKET_RESULT) {
    subject = p.pick === 0 ? home : p.pick === 2 ? away : "Draw";
    flag = subject === "Draw" ? "🤝" : teamFlag(subject);
  } else if (p.marketType === MARKET_OVER_UNDER) {
    marketLabel = "Over / Under · 2.5 goals";
    subject = p.pick === 0 ? "Over 2.5" : "Under 2.5";
    flag = "⚽";
  } else if (p.marketType === MARKET_BTTS) {
    marketLabel = "Both teams to score";
    subject = p.pick === 0 ? "Both score · Yes" : "Both score · No";
    flag = "🥅";
  } else {
    marketLabel = "Team to score 2+";
    subject = p.pick === 0 ? "Yes" : "No";
    flag = "⚽";
  }

  return {
    marketLabel,
    subject: subject || `#${p.fixtureId}`,
    betLabel: `My call · ${match}`,
    oddsX1000: p.oddsAtPick,
    rarity: RARITY[p.rarity] ?? "common",
    status: p.settled ? (p.won ? "won" : "lost") : "pending",
    flag,
    edition: p.edition,
    serialShort: `${p.user.slice(0, 4)}…${p.user.slice(-4)} · #${p.fixtureId}`,
    competitionLine: meta ? `World Cup 2026 · ${meta.round}` : "World Cup 2026",
  };
}

export default function CollectionScreen() {
  const insets = useSafeAreaInsets();
  const address = useWallet((s) => s.address);
  const [mine, setMine] = useState<PredictionView[] | null>(null);
  const [detail, setDetail] = useState<CardProps | null>(null);

  // Refetch every time the tab gains focus so a freshly minted card shows
  // without a manual reload.
  useFocusEffect(
    useCallback(() => {
      if (!address) {
        setMine(null);
        return;
      }
      let active = true;
      new KickchainReader()
        .getUserPredictions(new PublicKey(address))
        .then((p) => active && setMine(p))
        .catch(() => active && setMine([]));
      return () => {
        active = false;
      };
    }, [address])
  );

  const cards: CardProps[] = address && mine ? mine.map(toCard) : SAMPLES;
  const isPreview = !address;
  const sets: SetProgress[] | null = address && mine ? deriveSets(mine) : null;
  const album = sets?.find((s) => s.key === "wc26-album") ?? null;
  const teamSets = sets?.filter((s) => s.key !== "wc26-album") ?? [];
  // rarity tally for the collection legend
  const tally = RARITY.map((r) => ({ r, n: cards.filter((c) => c.rarity === r).length }));

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 90 }]}>
        <View style={styles.head}>
          <Text style={styles.title}>Collection</Text>
          <View style={styles.countChip}><Text style={styles.countChipText}>{cards.length} CARD{cards.length === 1 ? "" : "S"}</Text></View>
        </View>
        <Text style={styles.sub}>{isPreview ? "Preview of the collectible system — connect to start yours." : "Your on-chain World Cup pulls."}</Text>

        {/* rarity legend */}
        <View style={styles.tally}>
          {tally.map(({ r, n }) => {
            const acc = rarityTheme(r).accent;
            return (
              <View key={r} style={styles.tallyItem}>
                <View style={[styles.tallyDot, { backgroundColor: acc, shadowColor: acc }]} />
                <Text style={styles.tallyNum}>{n}</Text>
                <Text style={styles.tallyLabel}>{r.toUpperCase()}</Text>
              </View>
            );
          })}
        </View>

        {isPreview ? (
          <View style={styles.connect}>
            <Text style={styles.connectText}>Connect a wallet to see your cards.</Text>
            <ConnectWalletButton />
          </View>
        ) : album ? (
          <View style={styles.progress}>
            <View style={styles.progressRow}>
              <Text style={styles.progressLabel}>WC26 ALBUM</Text>
              <Text style={styles.progressVal}>{album.owned}<Text style={styles.progressTotal}> / {album.total}</Text>{album.complete ? "  ✦" : ""}</Text>
            </View>
            <View style={styles.bar}><View style={[styles.barFill, { width: `${Math.min(100, (album.owned / album.total) * 100)}%` }]} /></View>
            {teamSets.length > 0 && (
              <View style={styles.pills}>
                {teamSets.map((s) => (
                  <View key={s.key} style={[styles.pill, s.complete && styles.pillDone]}>
                    <Text style={[styles.pillText, s.complete && styles.pillTextDone]} numberOfLines={1}>
                      {s.complete ? "✦ " : ""}{s.label}
                    </Text>
                    <Text style={[styles.pillCount, s.complete && styles.pillTextDone]}>{s.owned}/{s.total}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        ) : null}

        {cards.length === 0 ? (
          <Text style={styles.empty}>No cards yet — make a prediction on the Matches tab to mint one.</Text>
        ) : (
          <View style={styles.grid}>
            {cards.map((c, i) => (
              <Animated.View key={i} entering={FadeInDown.duration(360).delay(i * 90)} style={styles.cell}>
                <Pressable onPress={() => setDetail(c)}>
                  <Card {...c} />
                  {!isPreview && <Text style={styles.nftHint}>◆ On-chain NFT · in your wallet · tap to open</Text>}
                </Pressable>
              </Animated.View>
            ))}
          </View>
        )}
      </ScrollView>

      {detail ? <CardDetail card={detail} onClose={() => setDetail(null)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: kc.bg },
  content: { paddingHorizontal: 16 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { color: kc.text, fontFamily: "Oswald", fontSize: 36, fontWeight: "700", letterSpacing: 0.5 },
  countChip: { backgroundColor: "rgba(242,193,78,0.12)", borderColor: "rgba(242,193,78,0.4)", borderWidth: 1, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  countChipText: { color: kc.gold, fontSize: 10.5, fontWeight: "700", letterSpacing: 1 },
  sub: { color: kc.textMuted, fontSize: 13, marginTop: 4, marginBottom: 16, lineHeight: 18 },
  tally: { flexDirection: "row", gap: 8, marginBottom: 16 },
  tallyItem: { flex: 1, alignItems: "center", backgroundColor: kc.surfaceAlt, borderColor: kc.border, borderWidth: 1, borderRadius: kc.radius.sm, paddingVertical: 10 },
  tallyDot: { width: 9, height: 9, borderRadius: 5, marginBottom: 5, shadowOpacity: 0.9, shadowRadius: 5, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
  tallyNum: { color: kc.text, fontFamily: "Oswald", fontSize: 19, fontWeight: "700" },
  tallyLabel: { color: kc.textMuted, fontSize: 8, letterSpacing: 1, marginTop: 1 },
  connect: { backgroundColor: kc.surfaceAlt, borderColor: kc.border, borderWidth: 1, borderRadius: kc.radius.md, padding: 14, marginBottom: 18, gap: 10 },
  connectText: { color: kc.textMuted, fontSize: 12.5, lineHeight: 18 },
  progress: { backgroundColor: kc.surfaceAlt, borderColor: kc.border, borderWidth: 1, borderRadius: kc.radius.md, padding: 14, marginBottom: 18 },
  progressRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  progressLabel: { color: kc.textMuted, fontSize: 11, letterSpacing: 2, fontWeight: "700" },
  progressVal: { color: kc.gold, fontFamily: "Oswald", fontSize: 17, fontWeight: "700" },
  progressTotal: { color: kc.textMuted, fontSize: 13, fontWeight: "600" },
  bar: { height: 6, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden" },
  barFill: { height: "100%", backgroundColor: kc.gold },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  pill: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(255,255,255,0.05)", borderColor: kc.border, borderWidth: 1, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6 },
  pillDone: { backgroundColor: "rgba(242,193,78,0.14)", borderColor: kc.gold },
  pillText: { color: kc.textMuted, fontSize: 11.5, fontWeight: "600", maxWidth: 150 },
  pillCount: { color: kc.textMuted, fontSize: 11, fontWeight: "700" },
  pillTextDone: { color: kc.gold },
  empty: { color: kc.textMuted, textAlign: "center", marginTop: 40, opacity: 0.8 },
  grid: { gap: 22 },
  cell: { width: "100%" },
  nftHint: { color: kc.textMuted, fontSize: 10.5, letterSpacing: 0.5, marginTop: 7, textAlign: "center", opacity: 0.7 },
});
