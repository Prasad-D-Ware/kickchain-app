export interface ScoreRecord {
  action: string;
  statusId: number;
  ts: number;
  participant1IsHome: boolean;
  participant1Goals: number;
  participant2Goals: number;
}

export function deriveResult(scores: ScoreRecord[]): number | null {
  const finals = scores
    .filter((s) => s.action === "game_finalised" && s.statusId === 100)
    .sort((a, b) => b.ts - a.ts);
  const f = finals[0];
  if (!f) return null;

  const homeGoals = f.participant1IsHome ? f.participant1Goals : f.participant2Goals;
  const awayGoals = f.participant1IsHome ? f.participant2Goals : f.participant1Goals;

  if (homeGoals > awayGoals) return 1;
  if (homeGoals < awayGoals) return 3;
  return 2;
}
