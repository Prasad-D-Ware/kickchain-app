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
  useWindowDimensions,
  View,
} from "react-native";

import { cardArt } from "@/components/card/cardArt";
import { rarityTheme, type Rarity } from "@/components/card/rarity";
import { kc } from "@/theme/kickchain";

const GITHUB_URL = "https://github.com/Prasad-D-Ware/kickchain-app";
const DOCS_URL = "https://kickchain.mintlify.app";

type ShowcaseCard = {
  rarity: Rarity;
  subject: string;
  market: string;
  odds: string;
  serial: string;
};

const SHOWCASE: ShowcaseCard[] = [
  { rarity: "legendary", subject: "Morocco Win", market: "Match result", odds: "8.20", serial: "#0008" },
  { rarity: "rare", subject: "Over 2.5", market: "Total goals", odds: "2.35", serial: "#0114" },
  { rarity: "epic", subject: "Japan BTTS", market: "Both score", odds: "4.80", serial: "#0407" },
  { rarity: "common", subject: "Brazil Win", market: "Match result", odds: "1.82", serial: "#0029" },
  { rarity: "legendary", subject: "Korea Win", market: "Match result", odds: "10.40", serial: "#0012" },
  { rarity: "rare", subject: "USA Draw", market: "Match result", odds: "3.10", serial: "#0186" },
  { rarity: "epic", subject: "Under 2.5", market: "Total goals", odds: "5.50", serial: "#0322" },
  { rarity: "common", subject: "France Win", market: "Match result", odds: "1.64", serial: "#0061" },
];

const LOOP: [string, string, string][] = [
  ["01", "Predict", "Pick a live TxLINE market while the fixture is still moving."],
  ["02", "Mint", "Your call lands on Solana with odds-at-pick, rarity, and edition."],
  ["03", "Collect", "The prediction becomes a metal World Cup card in your album."],
  ["04", "Win", "Settled winners score rarity-weighted leaderboard points."],
];

const PROVENANCE = ["Odds locked at pick", "Four rarity tiers", "Wallet-owned on Solana"];

const PILLARS: [string, string, string][] = [
  ["App", "Anchor-free client", "Stays lean for Hermes — no on-chain SDK in the mobile bundle."],
  ["Program", "Markets & predictions", "Records every market and the exact call, on-chain, at pick time."],
  ["Crank", "Metaplex Core mint", "Turns settled state into IPFS metadata and a wallet-owned asset."],
];

const RARITY_LEGEND: { rarity: Rarity; label: string; band: string; points: string }[] = [
  { rarity: "common", label: "Common", band: "odds < 2.00", points: "×1" },
  { rarity: "rare", label: "Rare", band: "2.00 – 3.49", points: "×2" },
  { rarity: "epic", label: "Epic", band: "3.50 – 6.99", points: "×3" },
  { rarity: "legendary", label: "Legendary", band: "7.00 +", points: "×5" },
];

function useReduceMotionPreference() {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  return reduceMotion;
}

/** Branded text selection — keep selected text light on a gold-tinted highlight. */
function useSelectionStyle() {
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") {
      return;
    }
    const el = document.createElement("style");
    el.setAttribute("data-kc-selection", "");
    el.textContent =
      "::selection{background-color:rgba(242,193,78,0.30);color:#fff;}" +
      "::-moz-selection{background-color:rgba(242,193,78,0.30);color:#fff;}";
    document.head.appendChild(el);
    return () => {
      el.remove();
    };
  }, []);
}

/**
 * RNW-only staggered entrance. Animates position only — never opacity — so the
 * content is always visible even if the keyframes never fire (background tab,
 * headless render, reduced-motion). The reveal enhances an already-visible default.
 */
function enter(reduceMotion: boolean, delay: number, dy = 16) {
  if (reduceMotion || Platform.OS !== "web") {
    return null;
  }
  return {
    animationKeyframes: {
      "0%": { transform: [{ translateY: dy }] },
      "100%": { transform: [{ translateY: 0 }] },
    },
    animationDuration: "700ms",
    animationDelay: `${delay}ms`,
    animationTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
    animationFillMode: "both",
  } as any;
}

export default function Index() {
  if (Platform.OS !== "web") {
    return <Redirect href="/(tabs)/matches" />;
  }

  return <LandingPage />;
}

function LandingPage() {
  const reduceMotion = useReduceMotionPreference();
  useSelectionStyle();
  const { width } = useWindowDimensions();

  const wide = width >= 960;
  const mid = width >= 640;
  const gutter = wide ? 56 : mid ? 32 : 22;

  const headlineSize = wide ? 76 : mid ? 60 : Math.max(38, width * 0.11);
  const headlineLine = headlineSize * 1.06;
  const sectionSize = wide ? 46 : mid ? 40 : 32;

  // Responsive card sizing so the hero pair never forces horizontal overflow.
  const avail = Math.min(width, 1280) - gutter * 2;
  const heroFeaturedW = wide ? 268 : Math.min(248, Math.max(150, (avail - 18) * 0.52));
  const heroBackW = wide ? 210 : Math.min(210, Math.max(126, (avail - 18) * 0.42));
  const gridCardW = mid ? 210 : Math.max(150, (avail - 20) / 2);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <BackdropGlow reduceMotion={reduceMotion} />

      {/* Top bar */}
      <View style={[styles.topbar, { paddingHorizontal: gutter }]}>
        <View style={styles.brandLockup}>
          <Text style={styles.wordmark}>KICKCHAIN</Text>
          <Text style={styles.brandTag}>Solana · World Cup</Text>
        </View>
        <View style={styles.navLinks}>
          <NavLink label="Docs" onPress={() => void Linking.openURL(DOCS_URL)} />
          <NavLink label="GitHub" onPress={() => void Linking.openURL(GITHUB_URL)} />
        </View>
      </View>

      {/* Hero */}
      <View
        style={[
          styles.hero,
          {
            paddingHorizontal: gutter,
            flexDirection: wide ? "row" : "column",
            gap: wide ? 48 : 40,
            alignItems: wide ? "center" : "stretch",
          },
        ]}
      >
        <View style={[styles.heroCopy, { flex: wide ? 1.05 : undefined }]}>
          <Text style={[styles.headline, { fontSize: headlineSize, lineHeight: headlineLine }]} {...anim(enter(reduceMotion, 40))}>
            World Cup calls,{"\n"}minted as collectible proof.
          </Text>
          <Text style={styles.deck} {...anim(enter(reduceMotion, 140))}>
            Pick live TxLINE odds, mint the prediction on Solana, and reveal a rarity-tiered
            card. Correct long-shots score the most — the binder becomes the scoreboard.
          </Text>

          <View style={styles.actions} {...anim(enter(reduceMotion, 220))}>
            <Pressable
              accessibilityRole="link"
              onPress={() => void Linking.openURL(GITHUB_URL)}
              style={({ hovered }: any) => [
                styles.primaryAction,
                Platform.OS === "web" ? ({ cursor: "pointer", transition: "transform 180ms ease, box-shadow 180ms ease" } as any) : null,
                hovered ? styles.primaryActionHot : null,
              ]}
            >
              <Text style={styles.primaryActionText}>View codebase</Text>
              <Text style={styles.primaryActionArrow}>→</Text>
            </Pressable>
            <Pressable
              accessibilityRole="link"
              onPress={() => void Linking.openURL(DOCS_URL)}
              style={({ hovered }: any) => [
                styles.secondaryAction,
                Platform.OS === "web" ? ({ cursor: "pointer", transition: "border-color 180ms ease, background-color 180ms ease" } as any) : null,
                hovered ? styles.secondaryActionHot : null,
              ]}
            >
              <Text style={styles.secondaryActionText}>Read the docs</Text>
            </Pressable>
          </View>

          <View style={styles.provenance} {...anim(enter(reduceMotion, 300))}>
            {PROVENANCE.map((item, i) => (
              <View key={item} style={styles.provItem}>
                {i > 0 ? <View style={styles.provDot} /> : null}
                <Text style={styles.provText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>

        <View
          style={[
            styles.heroCards,
            { flex: wide ? 1 : undefined, justifyContent: wide ? "flex-end" : "center" },
          ]}
        >
          <View {...anim(floatStyle(reduceMotion, 0))}>
            <LandingCard item={SHOWCASE[0]} index={0} reduceMotion={reduceMotion} width={heroFeaturedW} />
          </View>
          <View style={styles.heroCardBack} {...anim(floatStyle(reduceMotion, 900))}>
            <LandingCard item={SHOWCASE[2]} index={1} reduceMotion={reduceMotion} width={heroBackW} />
          </View>
        </View>
      </View>

      {/* The loop — a genuine ordered sequence */}
      <View style={[styles.loopBand, { paddingHorizontal: gutter }]}>
        <View style={[styles.loopRow, { flexDirection: mid ? "row" : "column" }]}>
          {LOOP.map(([num, title, body], i) => (
            <View
              key={title}
              style={[styles.loopItem, mid ? styles.loopItemWide : null]}
              {...anim(enter(reduceMotion, 80 * i))}
            >
              <Text style={styles.loopNum}>{num}</Text>
              <Text style={styles.loopTitle}>{title}</Text>
              <Text style={styles.loopBody}>{body}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Card is state */}
      <View style={[styles.systemBand, { paddingHorizontal: gutter }]}>
        <Text style={[styles.sectionTitle, { fontSize: sectionSize, lineHeight: sectionSize * 1.14, maxWidth: 760 }]}>
          The card is not a skin. It is state.
        </Text>
        <Text style={styles.sectionCopy}>
          One prediction, three jobs done cleanly. The result is a card that is provable, not
          decorative — you own the asset, and it carries the exact call you made.
        </Text>

        <View style={[styles.pillarGrid, { flexDirection: mid ? "row" : "column" }]}>
          {PILLARS.map(([tag, title, body], i) => (
            <View key={tag} style={[styles.pillar, mid ? styles.pillarWide : null]} {...anim(enter(reduceMotion, 90 * i))}>
              <Text style={styles.pillarTag}>{tag}</Text>
              <Text style={styles.pillarTitle}>{title}</Text>
              <Text style={styles.pillarBody}>{body}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Rarity floor */}
      <View style={[styles.cardSection, { paddingHorizontal: gutter }]}>
        <View style={styles.cardSectionHeader}>
          <Text style={[styles.sectionTitle, { fontSize: sectionSize, lineHeight: sectionSize * 1.14 }]}>Rarity is earned by odds.</Text>
          <Text style={styles.sectionCopy}>
            Longer odds mint rarer cards — and rarer cards weigh more when they settle. The
            binder rewards conviction, not volume.
          </Text>
        </View>

        <View style={styles.legend}>
          {RARITY_LEGEND.map((r) => {
            const t = rarityTheme(r.rarity);
            return (
              <View key={r.rarity} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: t.accent }]} />
                <Text style={styles.legendLabel}>{r.label}</Text>
                <Text style={styles.legendBand}>{r.band}</Text>
                <Text style={[styles.legendPoints, { color: t.accent }]}>{r.points}</Text>
              </View>
            );
          })}
        </View>

        <View style={styles.grid}>
          {SHOWCASE.map((item, index) => (
            <LandingCard key={`${item.subject}-${item.serial}`} item={item} index={index} reduceMotion={reduceMotion} width={gridCardW} />
          ))}
        </View>
      </View>

      {/* Footer */}
      <View style={[styles.footer, { paddingHorizontal: gutter }]}>
        <View style={styles.footerBrand}>
          <Text style={styles.wordmark}>KICKCHAIN</Text>
          <Text style={styles.footerNote}>Predict · Mint · Collect · Win</Text>
        </View>
        <View style={styles.footerLinks}>
          <NavLink label="Docs" onPress={() => void Linking.openURL(DOCS_URL)} />
          <NavLink label="GitHub" onPress={() => void Linking.openURL(GITHUB_URL)} />
          <Text style={styles.footerYear}>Built on Solana · 2026</Text>
        </View>
      </View>
    </ScrollView>
  );
}

/** Spread helper so entrance/float style objects merge cleanly onto `style`. */
function anim(style: any) {
  return style ? { style } : {};
}

function floatStyle(reduceMotion: boolean, delay: number) {
  if (reduceMotion || Platform.OS !== "web") {
    return null;
  }
  return {
    animationKeyframes: {
      "0%": { transform: [{ translateY: 0 }] },
      "50%": { transform: [{ translateY: -12 }] },
      "100%": { transform: [{ translateY: 0 }] },
    },
    animationDuration: "6000ms",
    animationDelay: `${delay}ms`,
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
  } as any;
}

function NavLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={({ hovered }: any) => [
        Platform.OS === "web" ? ({ cursor: "pointer", transition: "color 160ms ease" } as any) : null,
      ]}
    >
      {({ hovered }: any) => (
        <Text style={[styles.navLink, hovered ? styles.navLinkHot : null]}>{label}</Text>
      )}
    </Pressable>
  );
}

function BackdropGlow({ reduceMotion }: { reduceMotion: boolean }) {
  if (Platform.OS !== "web") {
    return null;
  }
  return (
    <View
      pointerEvents="none"
      style={
        {
          position: "absolute",
          top: -160,
          right: -120,
          width: 620,
          height: 620,
          borderRadius: 620,
          backgroundImage:
            "radial-gradient(closest-side, rgba(242,193,78,0.16), rgba(242,193,78,0.04) 55%, transparent 72%)",
          filter: "blur(8px)",
        } as any
      }
    />
  );
}

function LandingCard({
  item,
  index,
  reduceMotion,
  width,
}: {
  item: ShowcaseCard;
  index: number;
  reduceMotion: boolean;
  width?: number;
}) {
  const [hovered, setHovered] = useState(false);
  const theme = rarityTheme(item.rarity);
  const lift = hovered && !reduceMotion ? -10 : 0;
  const rotate = hovered && !reduceMotion ? `${index % 2 === 0 ? -1.5 : 1.5}deg` : "0deg";

  return (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={`${item.rarity} Kickchain card — ${item.subject}, odds ${item.odds}`}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={[
        styles.cardShell,
        width ? { width } : null,
        {
          borderColor: hovered ? theme.accent : "rgba(255,255,255,0.12)",
          transform: [{ translateY: lift }, { rotate }],
        },
        Platform.OS === "web"
          ? ({
              cursor: "pointer",
              transition: "transform 260ms cubic-bezier(0.16,1,0.3,1), box-shadow 260ms ease, border-color 200ms ease",
              boxShadow: hovered
                ? `0 26px 52px color-mix(in srgb, ${theme.accent} 34%, transparent)`
                : "0 16px 34px rgba(0,0,0,0.34)",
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

const HAIR = "rgba(255,255,255,0.09)";

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: kc.bg,
  },
  content: {
    paddingBottom: 0,
    maxWidth: 1280,
    width: "100%",
    marginHorizontal: "auto",
  },

  // Top bar
  topbar: {
    paddingTop: 26,
    paddingBottom: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandLockup: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 12,
    flexWrap: "wrap",
  },
  wordmark: {
    color: kc.text,
    fontFamily: "Oswald_700Bold",
    fontSize: 21,
    letterSpacing: 1,
  },
  brandTag: {
    color: kc.textMuted,
    fontSize: 12.5,
    letterSpacing: 0.3,
  },
  navLinks: {
    flexDirection: "row",
    gap: 26,
    alignItems: "center",
  },
  navLink: {
    color: "#c3cbdc",
    fontFamily: "Oswald_400Regular",
    fontSize: 15,
    letterSpacing: 0.4,
  },
  navLinkHot: {
    color: kc.gold,
  },

  // Hero
  hero: {
    paddingTop: 64,
    paddingBottom: 84,
  },
  heroCopy: {
    maxWidth: 620,
    gap: 24,
  },
  headline: {
    color: kc.text,
    fontFamily: "Oswald_700Bold",
    letterSpacing: -0.5,
  },
  deck: {
    color: "#c7cedd",
    fontSize: 18.5,
    lineHeight: 30,
    maxWidth: 540,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    marginTop: 4,
    alignItems: "center",
  },
  primaryAction: {
    alignSelf: "flex-start",
    backgroundColor: kc.gold,
    borderRadius: 10,
    paddingHorizontal: 22,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  primaryActionHot: {
    ...(Platform.OS === "web"
      ? ({ transform: "translateY(-2px)", boxShadow: "0 14px 30px rgba(242,193,78,0.34)" } as any)
      : {}),
  },
  primaryActionText: {
    color: "#0b0c12",
    fontFamily: "Oswald_700Bold",
    fontSize: 16,
    letterSpacing: 0.3,
  },
  primaryActionArrow: {
    color: "#0b0c12",
    fontSize: 16,
    fontWeight: "700",
  },
  secondaryAction: {
    alignSelf: "flex-start",
    borderRadius: 10,
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },
  secondaryActionHot: {
    borderColor: "rgba(242,193,78,0.55)",
    backgroundColor: "rgba(242,193,78,0.06)",
  },
  secondaryActionText: {
    color: kc.text,
    fontFamily: "Oswald_400Regular",
    fontSize: 16,
    letterSpacing: 0.3,
  },
  provenance: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 14,
    marginTop: 8,
  },
  provItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  provDot: {
    width: 3,
    height: 3,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.28)",
  },
  provText: {
    color: kc.textMuted,
    fontSize: 13.5,
    letterSpacing: 0.2,
  },

  heroCards: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "flex-end",
    gap: 18,
    minHeight: 320,
  },
  heroCardBack: {
    marginBottom: 34,
  },

  // Loop
  loopBand: {
    paddingVertical: 40,
    borderTopWidth: 1,
    borderColor: HAIR,
  },
  loopRow: {
    gap: 4,
    alignItems: "stretch",
  },
  loopItem: {
    paddingVertical: 20,
    gap: 8,
  },
  loopItemWide: {
    flex: 1,
    paddingRight: 26,
    borderLeftWidth: 0,
  },
  loopNum: {
    color: kc.gold,
    fontFamily: "BodoniModa_700Bold",
    fontSize: 30,
    letterSpacing: 0.5,
  },
  loopTitle: {
    color: kc.text,
    fontFamily: "Oswald_700Bold",
    fontSize: 22,
    letterSpacing: 0.3,
    marginTop: 2,
  },
  loopBody: {
    color: "#aab3c6",
    fontSize: 14.5,
    lineHeight: 22,
    maxWidth: 280,
  },

  // System band
  systemBand: {
    paddingTop: 88,
    paddingBottom: 40,
    gap: 20,
  },
  sectionTitle: {
    color: kc.text,
    fontFamily: "Oswald_700Bold",
    letterSpacing: -0.4,
  },
  sectionCopy: {
    color: "#bcc5d6",
    fontSize: 17,
    lineHeight: 28,
    maxWidth: 640,
  },
  pillarGrid: {
    marginTop: 28,
    gap: 20,
  },
  pillar: {
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    paddingTop: 18,
    gap: 8,
  },
  pillarWide: {
    flex: 1,
  },
  pillarTag: {
    color: kc.teal,
    fontFamily: "Oswald_700Bold",
    fontSize: 12.5,
    letterSpacing: 1.4,
  },
  pillarTitle: {
    color: kc.text,
    fontFamily: "Oswald_700Bold",
    fontSize: 20,
    letterSpacing: 0.2,
  },
  pillarBody: {
    color: "#a7b0c4",
    fontSize: 14.5,
    lineHeight: 22,
    maxWidth: 300,
  },

  // Rarity floor
  cardSection: {
    paddingTop: 72,
    paddingBottom: 96,
    gap: 30,
  },
  cardSectionHeader: {
    gap: 16,
  },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: HAIR,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 8,
  },
  legendLabel: {
    color: kc.text,
    fontFamily: "Oswald_700Bold",
    fontSize: 13,
    letterSpacing: 0.3,
  },
  legendBand: {
    color: kc.textMuted,
    fontSize: 12.5,
    fontVariant: ["tabular-nums"],
  },
  legendPoints: {
    fontFamily: "BodoniModa_700Bold",
    fontSize: 15,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 20,
    justifyContent: "flex-start",
  },

  // Cards
  cardShell: {
    width: 210,
    aspectRatio: 0.72,
    borderWidth: 1,
    borderRadius: 18,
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
    ...(Platform.OS === "web" ? ({ transition: "left 420ms ease, opacity 420ms ease" } as any) : {}),
  },
  shineHot: {
    left: 170,
    opacity: 0.2,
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
    letterSpacing: 0.6,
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
    letterSpacing: 0.8,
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
    fontVariant: ["tabular-nums"],
    letterSpacing: 0.4,
  },
  cardSerial: {
    color: "#909ab0",
    fontSize: 11,
    fontVariant: ["tabular-nums"],
  },

  // Footer
  footer: {
    paddingTop: 34,
    paddingBottom: 40,
    borderTopWidth: 1,
    borderColor: HAIR,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 20,
    alignItems: "center",
    justifyContent: "space-between",
  },
  footerBrand: {
    gap: 4,
  },
  footerNote: {
    color: kc.textMuted,
    fontSize: 13,
    letterSpacing: 0.4,
  },
  footerLinks: {
    flexDirection: "row",
    alignItems: "center",
    gap: 26,
    flexWrap: "wrap",
  },
  footerYear: {
    color: "#7f889c",
    fontSize: 12.5,
    letterSpacing: 0.3,
  },
});
