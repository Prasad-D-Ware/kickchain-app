import { Image, StyleSheet, Text, View, type ImageSourcePropType } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { rarityTheme, type Rarity } from "@/components/card/rarity";
import { cardArt } from "@/components/card/cardArt";

export type CardStatus = "pending" | "won" | "lost" | "live";

export type CardProps = {
  /** e.g. "MATCH RESULT · FULL TIME", "OVER/UNDER · 2.5 GOALS", "BOTH TEAMS TO SCORE" */
  marketLabel: string;
  /** hero subject, e.g. "FRANCE" or "OVER 2.5" */
  subject: string;
  /** the pick line, e.g. "MY CALL · HOME WIN vs SPAIN" */
  betLabel: string;
  oddsX1000: number;
  rarity: Rarity;
  status: CardStatus;
  /** emoji flag/crest placeholder (shown only if art is explicitly disabled) */
  flag?: string;
  /** optional AI hero art by remote uri (overrides the bundled rarity art) */
  artUri?: string;
  /** set false to fall back to the emoji flag instead of the bundled AI art */
  showArt?: boolean;
  edition?: number;
  serialShort: string; // e.g. "9Bps…s7K2 · #18237038"
  competitionLine?: string; // e.g. "WORLD CUP 2026 · SEMI-FINAL"
};

const STATUS_TEXT: Record<CardStatus, string> = {
  won: "🏆 WON",
  pending: "PENDING",
  lost: "MISSED",
  live: "LIVE",
};

// steel frame per rarity (legendary goes gold, others cool steel)
function frameColors(rarity: Rarity): [string, string, string] {
  if (rarity === "legendary") return ["#f8e6b0", "#8a6a2c", "#f8e6b0"];
  const t = rarityTheme(rarity);
  return ["#5a6478", t.frame, "#20242f"];
}

export function Card(props: CardProps) {
  const {
    marketLabel, subject, betLabel, oddsX1000, rarity, status,
    flag = "⚽", artUri, showArt = true, serialShort, competitionLine = "WORLD CUP 2026",
  } = props;
  const t = rarityTheme(rarity);
  // Bundled rarity art matches the minted NFT; a remote artUri overrides it.
  const heroSource: ImageSourcePropType | null = artUri
    ? { uri: artUri }
    : showArt
      ? cardArt(rarity)
      : null;
  const odds = (oddsX1000 / 1000).toFixed(2);
  const heroTint =
    rarity === "legendary" ? ["#4a3a12", "#241a06"] :
    rarity === "epic" ? ["#2a1c52", "#150e30"] :
    rarity === "rare" ? ["#16305e", "#0e1830"] :
    ["#232a3d", "#12151f"];

  return (
    <View style={styles.wrap}>
      {/* metal frame */}
      <LinearGradient colors={frameColors(rarity)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.frame}>
        <View style={styles.face}>
          {/* hero */}
          <View style={styles.hero}>
            <LinearGradient colors={heroTint as [string, string]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
            {heroSource ? (
              <Image source={heroSource} style={styles.heroImg} resizeMode="cover" />
            ) : (
              <View style={styles.heroArt}><Text style={styles.flag}>{flag}</Text></View>
            )}
            {/* fade into the body — kept low so the centered figure stays visible */}
            <LinearGradient colors={["transparent", "transparent", "#0d1020"]} locations={[0, 0.78, 1]} style={StyleSheet.absoluteFill} />
          </View>

          {/* foil streak */}
          {t.foil !== "none" ? (
            <LinearGradient
              colors={
                t.foil === "holo"
                  ? ["transparent", "rgba(255,255,255,0.10)", "rgba(190,150,255,0.10)", "rgba(255,215,120,0.12)", "transparent"]
                  : ["transparent", "rgba(255,255,255,0.14)", "transparent"]
              }
              locations={t.foil === "holo" ? [0.28, 0.44, 0.5, 0.58, 0.72] : [0.42, 0.5, 0.58]}
              start={{ x: 0.05, y: 0 }} end={{ x: 0.95, y: 1 }}
              style={[StyleSheet.absoluteFill, styles.foil]} pointerEvents="none"
            />
          ) : null}

          {/* name plate */}
          <View style={styles.plate}><Text style={styles.plateText}>KICKCHAIN</Text></View>
          {/* rank badge */}
          <View style={[styles.rank, { borderColor: t.accent }]}><Text style={[styles.rankText, { color: t.accent }]}>WC{"\n"}26</Text></View>
          {/* status chip */}
          <View style={[styles.chip, { borderColor: t.accent }]}><Text style={[styles.chipText, { color: t.accent }]}>{STATUS_TEXT[status]}</Text></View>

          {/* serial spine */}
          <View style={styles.spine}><Text style={styles.spineText}>{competitionLine.toUpperCase()}</Text></View>

          {/* body */}
          <View style={styles.body}>
            <Text style={[styles.market, { color: t.accent }]}>{marketLabel.toUpperCase()}</Text>
            <Text style={styles.subject}>{subject.toUpperCase()}</Text>
            <Text style={styles.bet}>{betLabel.toUpperCase()}</Text>
            <LinearGradient colors={["transparent", t.accent, "transparent"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.rule} />
            <Text style={styles.foot}>◆ VERIFIED ON SOLANA · {serialShort}</Text>
          </View>

          {/* odds plate */}
          <View style={[styles.odds, { borderColor: t.accent }]}>
            <Text style={styles.oddsLabel}>ODDS</Text>
            <Text style={styles.oddsNum}>{odds}</Text>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%", aspectRatio: 0.72 },
  frame: { flex: 1, borderRadius: 20, padding: 5 },
  face: { flex: 1, borderRadius: 15, overflow: "hidden", backgroundColor: "#0d1020" },
  hero: { position: "absolute", top: 0, left: 0, right: 0, height: "66%", overflow: "hidden" },
  heroImg: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
  heroArt: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  flag: { fontSize: 88 },
  foil: { borderRadius: 15 },
  plate: {
    position: "absolute", top: 14, left: 14, paddingVertical: 5, paddingLeft: 10, paddingRight: 16,
    backgroundColor: "#3b414f", borderTopLeftRadius: 4, borderBottomLeftRadius: 4,
    transform: [{ skewX: "-12deg" }],
  },
  plateText: { color: "#fff", fontFamily: "Oswald", fontSize: 13, fontWeight: "700", letterSpacing: 3 },
  rank: {
    position: "absolute", top: 14, right: 14, width: 40, height: 46, borderRadius: 8, borderWidth: 1.5,
    alignItems: "center", justifyContent: "center", backgroundColor: "rgba(20,24,34,0.7)",
    transform: [{ rotate: "45deg" }],
  },
  rankText: { fontFamily: "Oswald", fontSize: 9, fontWeight: "700", letterSpacing: 1, textAlign: "center", transform: [{ rotate: "-45deg" }] },
  chip: {
    position: "absolute", top: 70, right: 14, borderWidth: 1.5, borderRadius: 999,
    paddingHorizontal: 10, paddingVertical: 3, backgroundColor: "rgba(0,0,0,0.4)",
  },
  chipText: { fontFamily: "Oswald", fontSize: 10, fontWeight: "700", letterSpacing: 1.5 },
  spine: { position: "absolute", left: 3, top: 0, bottom: 0, width: 16, alignItems: "center", justifyContent: "center" },
  spineText: { color: "#5a6274", fontSize: 7, letterSpacing: 3, transform: [{ rotate: "-90deg" }], width: 300, textAlign: "center" },
  body: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingBottom: 16, gap: 5 },
  market: { fontFamily: "Oswald", fontSize: 10, fontWeight: "700", letterSpacing: 3 },
  subject: { fontFamily: "Oswald", color: "#fff", fontSize: 32, fontWeight: "700", letterSpacing: 1 },
  bet: { fontFamily: "Oswald", color: "#c7cede", fontSize: 11, letterSpacing: 2 },
  rule: { height: 1, marginVertical: 5, opacity: 0.6 },
  foot: { color: "#8b93aa", fontSize: 8, letterSpacing: 1.5 },
  odds: {
    position: "absolute", bottom: 16, right: 16, width: 84, height: 84, borderRadius: 14, borderWidth: 2,
    alignItems: "center", justifyContent: "center", backgroundColor: "rgba(18,22,34,0.92)",
    transform: [{ rotate: "45deg" }],
  },
  oddsLabel: { color: "#aeb6c8", fontSize: 8, letterSpacing: 2, transform: [{ rotate: "-45deg" }], marginBottom: 2 },
  oddsNum: { fontFamily: "Oswald", color: "#fff", fontSize: 26, fontWeight: "700", transform: [{ rotate: "-45deg" }] },
});
