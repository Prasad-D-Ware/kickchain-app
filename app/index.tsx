import { Redirect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { cardArt } from "@/components/card/cardArt";
import { rarityTheme, type Rarity } from "@/components/card/rarity";
import { kc } from "@/theme/kickchain";

const GITHUB_URL = "https://github.com/Prasad-D-Ware/kickchain-app";

type ShowcaseCard = {
  rarity: Rarity;
  subject: string;
  market: string;
  odds: string;
  serial: string;
};

const SHOWCASE: ShowcaseCard[] = [
  { rarity: "common", subject: "Brazil Win", market: "Match result", odds: "1.82", serial: "#0029" },
  { rarity: "rare", subject: "Over 2.5", market: "Total goals", odds: "2.35", serial: "#0114" },
  { rarity: "epic", subject: "Japan BTTS", market: "Both score", odds: "4.80", serial: "#0407" },
  { rarity: "legendary", subject: "Morocco Win", market: "Match result", odds: "8.20", serial: "#0008" },
  { rarity: "rare", subject: "USA Draw", market: "Match result", odds: "3.10", serial: "#0186" },
  { rarity: "common", subject: "France Win", market: "Match result", odds: "1.64", serial: "#0061" },
  { rarity: "epic", subject: "Under 2.5", market: "Total goals", odds: "5.50", serial: "#0322" },
  { rarity: "legendary", subject: "Korea Win", market: "Match result", odds: "10.40", serial: "#0012" },
];

const LOOP = [
  ["Predict", "Choose a live TxLINE market while the fixture is still moving."],
  ["Mint", "Your pick lands on Solana with odds-at-pick, rarity, and edition."],
  ["Collect", "The prediction becomes a metal World Cup card in your album."],
  ["Win", "Settled winners score rarity-weighted leaderboard points."],
];

function useReduceMotionPreference() {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  return reduceMotion;
}

export default function Index() {
  if (Platform.OS !== "web") {
    return <Redirect href="/(tabs)/matches" />;
  }

  return <LandingPage />;
}

function LandingPage() {
  const reduceMotion = useReduceMotionPreference();

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <View style={styles.heroCopy}>
          <Text style={styles.brand}>KICKCHAIN</Text>
          <Text style={styles.headline}>
            World Cup calls, minted as collectible proof.
          </Text>
          <Text style={styles.deck}>
            Pick live TxLINE odds, mint the prediction on Solana, reveal a rarity-tiered card, and climb a leaderboard that rewards correct long-shot calls.
          </Text>
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="link"
              onPress={() => void Linking.openURL(GITHUB_URL)}
              style={styles.primaryAction}
            >
              <Text style={styles.primaryActionText}>View codebase on GitHub</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.heroCards}>
          <LandingCard item={SHOWCASE[3]} index={0} reduceMotion={reduceMotion} featured />
          <LandingCard item={SHOWCASE[1]} index={1} reduceMotion={reduceMotion} />
        </View>
      </View>

      <View style={styles.loopBand}>
        {LOOP.map(([title, body]) => (
          <View key={title} style={styles.loopItem}>
            <Text style={styles.loopTitle}>{title}</Text>
            <Text style={styles.loopBody}>{body}</Text>
          </View>
        ))}
      </View>

      <View style={styles.systemBand}>
        <Text style={styles.sectionTitle}>The card is not a skin. It is state.</Text>
        <Text style={styles.sectionCopy}>
          Kickchain separates the job cleanly: the mobile app stays Anchor-free for Hermes, the program records markets and predictions, and the crank turns verified prediction state into IPFS metadata and a wallet-owned Metaplex Core asset.
        </Text>
      </View>

      <View style={styles.cardSection}>
        <View style={styles.cardSectionHeader}>
          <Text style={styles.sectionTitle}>Rarity floor</Text>
          <Text style={styles.sectionCopy}>
            Odds decide rarity: common, rare, epic, legendary. Hover foundations are wired per rarity so the final effects can become foil, parallax, shine, or material-specific reveals.
          </Text>
        </View>
        <View style={styles.grid}>
          {SHOWCASE.map((item, index) => (
            <LandingCard key={`${item.subject}-${item.serial}`} item={item} index={index} reduceMotion={reduceMotion} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

function LandingCard({
  item,
  index,
  reduceMotion,
  featured = false,
}: {
  item: ShowcaseCard;
  index: number;
  reduceMotion: boolean;
  featured?: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const theme = rarityTheme(item.rarity);
  const lift = hovered && !reduceMotion ? -10 : 0;
  const rotate = hovered && !reduceMotion ? `${index % 2 === 0 ? -2 : 2}deg` : "0deg";

  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={`${item.rarity} Kickchain card for ${item.subject}`}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={[
        styles.cardShell,
        featured ? styles.featuredCard : null,
        {
          borderColor: hovered ? theme.accent : "rgba(255,255,255,0.12)",
          transform: [{ translateY: lift }, { rotate }],
        },
        Platform.OS === "web"
          ? ({
              cursor: "pointer",
              boxShadow: hovered
                ? `0 24px 46px color-mix(in srgb, ${theme.accent} 32%, transparent)`
                : "0 18px 34px rgba(0,0,0,0.28)",
            } as any)
          : null,
      ]}
    >
      <LinearGradient
        colors={frameColors(item.rarity)}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cardFrame}
      >
        <View style={styles.cardFace}>
          <Image source={cardArt(item.rarity)} style={styles.cardImage} />
          <LinearGradient
            colors={["transparent", "rgba(8,10,18,0.25)", "#090b12"]}
            locations={[0, 0.48, 0.86]}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.shine, hovered && !reduceMotion ? styles.shineHot : null, { backgroundColor: theme.accent }]} />
          <View style={styles.cardTop}>
            <Text style={styles.cardMark}>KC</Text>
            <Text style={[styles.cardRarity, { color: theme.accent }]}>{item.rarity.toUpperCase()}</Text>
          </View>
          <View style={styles.cardBottom}>
            <Text style={styles.cardMarket}>{item.market.toUpperCase()}</Text>
            <Text style={styles.cardSubject}>{item.subject.toUpperCase()}</Text>
            <View style={styles.cardMeta}>
              <Text style={styles.cardOdds}>ODDS {item.odds}</Text>
              <Text style={styles.cardSerial}>{item.serial}</Text>
            </View>
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

function frameColors(rarity: Rarity): [string, string, string] {
  if (rarity === "legendary") return ["#f8e6b0", "#7d5f21", "#f2c14e"];
  if (rarity === "epic") return ["#c0adff", "#5a38c8", "#171124"];
  if (rarity === "rare") return ["#9fc4ff", "#2f6bd6", "#0e1830"];
  return ["#8a94a8", "#3a4150", "#151923"];
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: kc.bg,
  },
  content: {
    paddingBottom: 56,
  },
  hero: {
    minHeight: 720,
    paddingHorizontal: 22,
    paddingTop: 76,
    paddingBottom: 28,
    gap: 34,
    justifyContent: "space-between",
    backgroundColor: "#080912",
  },
  heroCopy: {
    maxWidth: 880,
    gap: 20,
  },
  brand: {
    color: kc.gold,
    fontFamily: "Oswald_700Bold",
    fontSize: 24,
    letterSpacing: 0,
  },
  headline: {
    color: kc.text,
    fontFamily: "Oswald_700Bold",
    fontSize: 68,
    lineHeight: 76,
    maxWidth: 920,
  },
  deck: {
    color: "#c5ccdc",
    fontSize: 19,
    lineHeight: 29,
    maxWidth: 690,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 8,
  },
  primaryAction: {
    backgroundColor: kc.gold,
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  primaryActionText: {
    color: "#111111",
    fontFamily: "Oswald_700Bold",
    fontSize: 16,
  },
  heroCards: {
    minHeight: 350,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 18,
    pointerEvents: "none",
  },
  loopBand: {
    paddingHorizontal: 22,
    paddingVertical: 28,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    backgroundColor: "#10131d",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  loopItem: {
    flexGrow: 1,
    flexBasis: 180,
    paddingVertical: 12,
    paddingRight: 18,
  },
  loopTitle: {
    color: kc.gold,
    fontFamily: "Oswald_700Bold",
    fontSize: 24,
  },
  loopBody: {
    color: "#aeb7c9",
    fontSize: 15,
    lineHeight: 22,
    marginTop: 6,
  },
  systemBand: {
    paddingHorizontal: 22,
    paddingVertical: 64,
    gap: 16,
    maxWidth: 980,
  },
  sectionTitle: {
    color: kc.text,
    fontFamily: "Oswald_700Bold",
    fontSize: 42,
    lineHeight: 50,
  },
  sectionCopy: {
    color: "#b8c1d2",
    fontSize: 17,
    lineHeight: 27,
    maxWidth: 760,
  },
  cardSection: {
    paddingHorizontal: 22,
    gap: 28,
  },
  cardSectionHeader: {
    gap: 14,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 18,
  },
  cardShell: {
    width: 220,
    aspectRatio: 0.72,
    borderWidth: 1,
    borderRadius: 18,
  },
  featuredCard: {
    width: 270,
  },
  cardFrame: {
    flex: 1,
    borderRadius: 18,
    padding: 5,
  },
  cardFace: {
    flex: 1,
    borderRadius: 13,
    overflow: "hidden",
    backgroundColor: "#0d1020",
  },
  cardImage: {
    ...StyleSheet.absoluteFill,
    width: "100%",
    height: "68%",
    objectFit: "cover",
  },
  shine: {
    position: "absolute",
    top: -80,
    left: -45,
    width: 90,
    height: 420,
    opacity: 0.08,
    transform: [{ rotate: "24deg" }],
  },
  shineHot: {
    left: 160,
    opacity: 0.18,
  },
  cardTop: {
    position: "absolute",
    top: 14,
    left: 14,
    right: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardMark: {
    color: kc.text,
    fontFamily: "Oswald_700Bold",
    fontSize: 18,
  },
  cardRarity: {
    fontFamily: "Oswald_700Bold",
    fontSize: 12,
  },
  cardBottom: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 14,
    gap: 5,
  },
  cardMarket: {
    color: "#aab3c6",
    fontFamily: "Oswald_700Bold",
    fontSize: 10,
  },
  cardSubject: {
    color: kc.text,
    fontFamily: "Oswald_700Bold",
    fontSize: 25,
    lineHeight: 30,
  },
  cardMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    paddingTop: 8,
  },
  cardOdds: {
    color: kc.text,
    fontSize: 11,
    fontWeight: "700",
  },
  cardSerial: {
    color: "#909ab0",
    fontSize: 11,
  },
});
