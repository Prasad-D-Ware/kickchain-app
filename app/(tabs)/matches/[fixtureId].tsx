import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PublicKey } from "@solana/web3.js";
import { kc } from "@/theme/kickchain";
import { useWallet } from "@/stores/useWallet";
import {
  KickchainReader, type MarketView,
  MARKET_RESULT, MARKET_OVER_UNDER, MARKET_BTTS,
} from "@/solanaLib/reader";
import { buildSubmitPredictionTx } from "@/solanaLib/predictionTx";
import { walletAdapter } from "@/solanaLib/walletAdapter";
import { getConnection } from "@/solanaLib/connection";
import { fixtureMeta, teamFlag } from "@/solanaLib/fixtureMap";
import { rarityFromOdds, rarityTheme } from "@/components/card/rarity";
import type { CardProps } from "@/components/card/Card";
import { MintReveal } from "@/components/card/MintReveal";
import { ConnectWalletButton } from "@/components/sports/worldcup2026/ConnectWalletButton";

type Tab = "result" | "goals" | "btts";
type Opt = { label: string; pick: number };

const MARKET_LABELS: Record<Tab, string> = {
  result: "Match result · full time",
  goals: "Over / Under · 2.5 goals",
  btts: "Both teams to score",
};

function optsFor(tab: Tab, home: string, away: string): { marketType: number; opts: Opt[] } {
  if (tab === "result") return { marketType: MARKET_RESULT, opts: [{ label: home, pick: 0 }, { label: "Draw", pick: 1 }, { label: away, pick: 2 }] };
  if (tab === "goals") return { marketType: MARKET_OVER_UNDER, opts: [{ label: "Over 2.5", pick: 0 }, { label: "Under 2.5", pick: 1 }] };
  return { marketType: MARKET_BTTS, opts: [{ label: "Both score · Yes", pick: 0 }, { label: "Both score · No", pick: 1 }] };
}

export default function MarketPicker() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { fixtureId } = useLocalSearchParams<{ fixtureId: string }>();
  const fid = Number(Array.isArray(fixtureId) ? fixtureId[0] : fixtureId);
  const meta = fixtureMeta(fid);
  const home = meta?.home ?? "Home";
  const away = meta?.away ?? "Away";
  const address = useWallet((s) => s.address);

  const [tab, setTab] = useState<Tab>("result");
  const [markets, setMarkets] = useState<Record<number, MarketView | null>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [reveal, setReveal] = useState<CardProps | null>(null);
  // marketType -> the pick the user already owns on this fixture (one card per market/wallet)
  const [ownedPicks, setOwnedPicks] = useState<Record<number, number>>({});

  useEffect(() => {
    const r = new KickchainReader();
    Promise.all([
      r.getMarket(fid, MARKET_RESULT, 0),
      r.getMarket(fid, MARKET_OVER_UNDER, 0),
      r.getMarket(fid, MARKET_BTTS, 0),
    ]).then(([res, ou, btts]) =>
      setMarkets({ [MARKET_RESULT]: res, [MARKET_OVER_UNDER]: ou, [MARKET_BTTS]: btts })
    ).catch(() => {});
  }, [fid]);

  // Which markets the user already minted on this fixture (refreshed on focus).
  const refreshOwned = useCallback(() => {
    if (!address) {
      setOwnedPicks({});
      return;
    }
    new KickchainReader()
      .getUserPredictions(new PublicKey(address))
      .then((preds) => {
        const owned: Record<number, number> = {};
        for (const p of preds) if (p.fixtureId === fid) owned[p.marketType] = p.pick;
        setOwnedPicks(owned);
      })
      .catch(() => {});
  }, [address, fid]);

  useFocusEffect(refreshOwned);

  const { marketType, opts } = optsFor(tab, home, away);
  const market = markets[marketType];
  const ownedPick = ownedPicks[marketType]; // undefined if this market is still open

  const mint = async (pick: number) => {
    if (!address || busy || ownedPick !== undefined) return;
    setBusy(true);
    setMsg(null);
    try {
      const odds = market?.odds[pick] ?? 0;
      const opt = opts.find((o) => o.pick === pick);
      const tx = await buildSubmitPredictionTx(new PublicKey(address), fid, marketType, 0, pick);
      await walletAdapter.signAndSendTransaction(tx, getConnection());
      const subject = opt?.label ?? "";
      setReveal({
        marketLabel: MARKET_LABELS[tab],
        subject: subject || `#${fid}`,
        betLabel: `My call · ${home} vs ${away}`,
        oddsX1000: odds,
        rarity: rarityFromOdds(odds),
        status: "pending",
        flag: tab === "result" ? (pick === 1 ? "🤝" : teamFlag(subject)) : tab === "goals" ? "⚽" : "🥅",
        serialShort: `${address.slice(0, 4)}…${address.slice(-4)} · #${fid}`,
        competitionLine: meta ? `World Cup 2026 · ${meta.round}` : "World Cup 2026",
      });
      setOwnedPicks((o) => ({ ...o, [marketType]: pick })); // lock this market immediately
    } catch (e: any) {
      setMsg("Mint failed — check the wallet is on devnet + funded, then try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 40 }]}>
        <Pressable onPress={() => router.back()} style={styles.back} hitSlop={8}><Text style={styles.backText}>‹ Matchday</Text></Pressable>
        <Text style={styles.title}>{teamFlag(home)} {home}  <Text style={styles.titleVs}>v</Text>  {away} {teamFlag(away)}</Text>
        <View style={styles.roundChip}>
          <Text style={styles.roundChipText}>{(meta?.round ?? "World Cup 2026").toUpperCase()} · MINT YOUR CALL</Text>
        </View>

        <View style={styles.tabs}>
          {(["result", "goals", "btts"] as Tab[]).map((t) => {
            const taken = ownedPicks[optsFor(t, home, away).marketType] !== undefined;
            return (
              <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabOn]}>
                <Text style={[styles.tabText, tab === t && styles.tabTextOn]}>{t === "result" ? "Result" : t === "goals" ? "Goals" : "BTTS"}</Text>
                {taken ? <View style={[styles.tabDot, tab === t && styles.tabDotOn]} /> : null}
              </Pressable>
            );
          })}
        </View>

        {!market ? (
          <Text style={styles.empty}>No on-chain market for this selection yet.</Text>
        ) : (
          opts.map((o) => {
            const odds = market.odds[o.pick] ?? 0;
            const r = rarityFromOdds(odds);
            const acc = rarityTheme(r).accent;
            const marketTaken = ownedPick !== undefined;
            const isMine = ownedPick === o.pick;
            const disabled = busy || !address || odds === 0 || marketTaken;
            const dim = odds === 0 || (marketTaken && !isMine);
            const glowColor = isMine ? kc.gold : acc;
            return (
              <Pressable
                key={o.pick}
                disabled={disabled}
                onPress={() => mint(o.pick)}
                style={[
                  styles.opt,
                  { borderColor: dim ? kc.border : glowColor, shadowColor: glowColor, opacity: dim ? 0.45 : 1 },
                  !dim && styles.optGlow,
                ]}
              >
                <View style={[styles.gem, { backgroundColor: glowColor, shadowColor: glowColor }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.optLabel}>{o.label}</Text>
                  {isMine ? (
                    <Text style={[styles.rar, { color: kc.gold }]}>✓ MINTED · {r.toUpperCase()}</Text>
                  ) : (
                    <Text style={[styles.rar, { color: acc }]}>{r.toUpperCase()} PULL</Text>
                  )}
                </View>
                <View style={[styles.oddsPlate, { borderColor: dim ? kc.border : glowColor }]}>
                  <Text style={styles.oddsPlateLabel}>ODDS</Text>
                  <Text style={styles.oddsPlateNum}>{odds ? (odds / 1000).toFixed(2) : "—"}</Text>
                </View>
              </Pressable>
            );
          })
        )}

        {!address ? (
          <View style={styles.connect}>
            <Text style={styles.connectText}>Connect a wallet to mint your prediction card.</Text>
            <ConnectWalletButton />
          </View>
        ) : ownedPick !== undefined ? (
          <Text style={styles.hint}>You’ve already pulled this market. One card per market, per wallet — try another tab or match.</Text>
        ) : (
          <Text style={styles.hint}>Tap a call to pull it as an on-chain card. Longer odds pull rarer cards.</Text>
        )}

        {busy ? <ActivityIndicator color={kc.gold} style={{ marginTop: 16 }} /> : null}
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}
      </ScrollView>

      {reveal ? (
        <MintReveal
          card={reveal}
          onViewCollection={() => {
            setReveal(null);
            router.push("/(tabs)/collection");
          }}
          onClose={() => setReveal(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: kc.bg },
  content: { paddingHorizontal: 16 },
  back: { paddingVertical: 6 },
  backText: { color: kc.gold, fontSize: 15, fontWeight: "600" },
  title: { color: kc.text, fontFamily: "Oswald", fontSize: 26, fontWeight: "700", marginTop: 8, letterSpacing: 0.3 },
  titleVs: { color: kc.textMuted, fontSize: 16, fontWeight: "400" },
  roundChip: { alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.05)", borderColor: kc.border, borderWidth: 1, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5, marginTop: 8, marginBottom: 18 },
  roundChipText: { color: kc.textMuted, fontSize: 10, fontWeight: "700", letterSpacing: 1.5 },
  tabs: { flexDirection: "row", gap: 8, marginBottom: 16 },
  tab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 9, borderRadius: 11, backgroundColor: kc.surfaceAlt },
  tabOn: { backgroundColor: kc.gold },
  tabText: { color: kc.textMuted, fontSize: 12.5, fontWeight: "700" },
  tabTextOn: { color: "#161514" },
  tabDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: kc.gold },
  tabDotOn: { backgroundColor: "#161514" },
  opt: {
    flexDirection: "row", alignItems: "center", gap: 13,
    backgroundColor: kc.surface, borderWidth: 1, borderRadius: 14, padding: 15, marginBottom: 11,
  },
  optGlow: { shadowOpacity: 0.28, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  gem: { width: 12, height: 12, borderRadius: 6, shadowOpacity: 0.9, shadowRadius: 7, shadowOffset: { width: 0, height: 0 }, elevation: 6 },
  optLabel: { color: kc.text, fontFamily: "Oswald", fontSize: 18, fontWeight: "700", letterSpacing: 0.3 },
  rar: { fontSize: 9.5, letterSpacing: 1.5, marginTop: 3, fontWeight: "700" },
  oddsPlate: { alignItems: "center", justifyContent: "center", minWidth: 62, borderWidth: 1.5, borderRadius: 12, paddingVertical: 6, paddingHorizontal: 10, backgroundColor: "rgba(10,11,18,0.5)" },
  oddsPlateLabel: { color: kc.textMuted, fontSize: 7.5, letterSpacing: 2 },
  oddsPlateNum: { color: kc.text, fontFamily: "Oswald", fontSize: 18, fontWeight: "700", marginTop: 1 },
  empty: { color: kc.textMuted, textAlign: "center", marginTop: 24 },
  connect: { backgroundColor: kc.surfaceAlt, borderColor: kc.border, borderWidth: 1, borderRadius: kc.radius.md, padding: 14, marginTop: 12, gap: 10 },
  connectText: { color: kc.textMuted, fontSize: 12.5 },
  hint: { color: kc.textMuted, fontSize: 12, marginTop: 12, opacity: 0.8, lineHeight: 17 },
  msg: { color: kc.text, textAlign: "center", marginTop: 14, fontSize: 13 },
});
