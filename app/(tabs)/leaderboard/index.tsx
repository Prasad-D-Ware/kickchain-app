import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { kc } from "@/theme/kickchain";
import { KickchainReader } from "@/solanaLib/reader";
import { useWallet } from "@/stores/useWallet";

type Row = { user: string; points: number; wins: number };

const SAMPLES: Row[] = [
  { user: "crypto…wolf", points: 148, wins: 12 },
  { user: "9Bps…s7K2", points: 132, wins: 9 },
  { user: "sol…benny", points: 119, wins: 8 },
  { user: "mint…queen", points: 97, wins: 6 },
  { user: "degen…11", points: 85, wins: 5 },
];

function short(u: string): string {
  return u.length > 12 ? `${u.slice(0, 4)}…${u.slice(-4)}` : u;
}
function initials(u: string): string {
  return u.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase();
}

export default function LeaderboardScreen() {
  const insets = useSafeAreaInsets();
  const address = useWallet((s) => s.address);
  const [rows, setRows] = useState<Row[]>(SAMPLES);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      new KickchainReader()
        .getLeaderboard()
        .then((r) => active && setRows(r.length ? r : SAMPLES))
        .catch(() => active && setRows(SAMPLES));
      return () => {
        active = false;
      };
    }, [])
  );

  const champ = rows[0];
  const rest = rows.slice(1);
  const maxPts = Math.max(1, ...rows.map((r) => r.points));

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 90 }]}>
        <Text style={styles.title}>Leaderboard</Text>
        <Text style={styles.sub}>Rarity-weighted wins · rarer cards score more</Text>

        {champ ? (
          <View style={styles.champWrap}>
            <LinearGradient
              colors={["rgba(242,193,78,0.18)", "rgba(242,193,78,0.03)"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.champ}
            >
              <View style={styles.champAv}>
                <Text style={styles.champAvText}>{initials(champ.user)}</Text>
              </View>
              <View style={styles.champMid}>
                <Text style={styles.champTag}>🏆  TOP OF THE TABLE</Text>
                <Text style={styles.champName} numberOfLines={1}>
                  {short(champ.user)}{address && champ.user === address ? " (you)" : ""}
                </Text>
                <Text style={styles.champStat}>{champ.wins} wins</Text>
              </View>
              <View style={styles.champPtsBox}>
                <Text style={styles.champPts}>{champ.points}</Text>
                <Text style={styles.champPtsLabel}>PTS</Text>
              </View>
            </LinearGradient>
          </View>
        ) : null}

        {rest.map((r, i) => {
          const rank = i + 2;
          const isYou = !!address && r.user === address;
          const medal = rank === 2 ? "🥈" : rank === 3 ? "🥉" : null;
          return (
            <View key={r.user} style={[styles.row, isYou && styles.rowYou]}>
              <View style={styles.rankBox}>
                {medal ? <Text style={styles.medal}>{medal}</Text> : <Text style={styles.rankNum}>{rank}</Text>}
              </View>
              <View style={styles.rowAv}><Text style={styles.rowAvText}>{initials(r.user)}</Text></View>
              <View style={styles.rowMid}>
                <Text style={styles.rowName} numberOfLines={1}>{short(r.user)}{isYou ? "  (you)" : ""}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${(r.points / maxPts) * 100}%` }]} />
                </View>
              </View>
              <View style={styles.rowRight}>
                <Text style={styles.rowPts}>{r.points}</Text>
                <Text style={styles.rowWins}>{r.wins}W</Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: kc.bg },
  content: { paddingHorizontal: 16 },
  title: { color: kc.text, fontFamily: "Oswald", fontSize: 36, fontWeight: "700", letterSpacing: 0.5 },
  sub: { color: kc.textMuted, fontSize: 13, marginTop: 4, marginBottom: 20, lineHeight: 18 },

  champWrap: {
    borderRadius: 18, marginBottom: 18,
    // iOS-only glow; no Android elevation (it renders a dark box inside the gradient)
    shadowColor: kc.gold, shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 6 },
  },
  champ: {
    flexDirection: "row", alignItems: "center", gap: 14,
    borderRadius: 18, borderWidth: 1, borderColor: "rgba(242,193,78,0.5)", padding: 16,
  },
  champAv: {
    width: 60, height: 60, borderRadius: 30, borderWidth: 2, borderColor: kc.gold,
    alignItems: "center", justifyContent: "center", backgroundColor: "rgba(10,11,18,0.5)",
  },
  champAvText: { color: kc.gold, fontFamily: "Oswald", fontSize: 20, fontWeight: "700" },
  champMid: { flex: 1 },
  champTag: { color: kc.gold, fontSize: 10.5, fontWeight: "700", letterSpacing: 1.5 },
  champName: { color: kc.text, fontFamily: "Oswald", fontSize: 22, fontWeight: "700", marginTop: 3 },
  champStat: { color: kc.textMuted, fontSize: 12, marginTop: 2 },
  champPtsBox: { alignItems: "center" },
  champPts: { color: kc.gold, fontFamily: "Oswald", fontSize: 34, fontWeight: "700", lineHeight: 36 },
  champPtsLabel: { color: kc.textMuted, fontSize: 9, letterSpacing: 2 },

  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11, paddingHorizontal: 6, borderRadius: 12 },
  rowYou: { backgroundColor: "rgba(242,193,78,0.08)" },
  rankBox: { width: 26, alignItems: "center" },
  rankNum: { color: kc.textMuted, fontFamily: "Oswald", fontWeight: "700", fontSize: 16 },
  medal: { fontSize: 18 },
  rowAv: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.06)", borderColor: kc.border, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  rowAvText: { color: kc.textMuted, fontFamily: "Oswald", fontSize: 13, fontWeight: "700" },
  rowMid: { flex: 1, gap: 6 },
  rowName: { color: kc.text, fontSize: 13.5, fontWeight: "600" },
  barTrack: { height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.07)", overflow: "hidden" },
  barFill: { height: "100%", backgroundColor: kc.gold, borderRadius: 3, opacity: 0.85 },
  rowRight: { alignItems: "flex-end", minWidth: 44 },
  rowPts: { color: kc.text, fontFamily: "Oswald", fontSize: 18, fontWeight: "700" },
  rowWins: { color: kc.textMuted, fontSize: 10.5, marginTop: 1 },
});
