# TxLINE player-prop spike — findings (2026-07-15)

**Question:** does the free TxLINE (devnet) tier expose player-prop odds + per-player goal stats, to support markets like "anytime scorer / 2+ player goals"?

**Answer: NO.** Probed live via `crank/scripts/spikeProps.ts` on WC fixtures 18241006 (England v Argentina) and 18237038 (France v Spain).

## Odds market types available (free tier)
- `1X2_PARTICIPANT_RESULT` — match result (home/draw/away). Already used.
- `OVERUNDER_PARTICIPANT_GOALS` — over/under **total goals** (lines like 2.5, 3.5).
- `ASIANHANDICAP_PARTICIPANT_GOALS` — Asian handicap on goals.
- **No scorer / anytime-scorer / first-scorer / player markets. "NONE FOUND."**

## Scores feed
- Team-level only: `Participant1`/`Participant2` → per-period (`H1/HT/H2/Total`) `Goals`, `YellowCards`, `Corners`.
- **No per-player goal attribution / no player objects.** Cannot settle any player prop.

## Implication
Player-prop cards (collect-the-players, "Mbappé hat-trick") are **not feasible** on the free feed. To do them we'd need a separate player-stats data source (paid tier or another API) — out of scope for the free/hackathon build.

## Pivot: match-level goal markets (all settleable from team goals)
Keep the gacha/rarity/collectible system; change the market set + card hero from **player** to **team/match**:
- **Match result (1X2)** — home/draw/away. ✓ (have it)
- **Over/Under total goals** — e.g. Over 2.5. Settle: sum both teams' Total goals vs line.
- **Both teams to score (BTTS)** — settle: both Participant Totals ≥ 1.
- **Team to score 2+** — settle: a Participant Total ≥ 2. (Team-level version of "2+ goals".)
- **Correct score / winning margin** — from the two team goal totals (higher rarity, longshot).

Rarity still scales with odds (longshot Over/correct-score → Epic/Legendary). Card hero art = **team kit / crest / match scene** (AI-generated), not individual players.

## Recommendation
Launch markets: **1X2 + Over/Under goals + BTTS + team-2+**. Card hero = team/match art. Revisit player props only if a player-stats data source is added later.
