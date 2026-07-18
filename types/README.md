# Types

Shared TypeScript types and interfaces, split by domain for clearer dependencies and reuse.

## Structure

- **`fight/`** — MMA/fight domain
  - `fighter.ts` — `BasicFighterInfo`, `FighterAnalysis`, `FighterPair`, `Range`
  - `prediction.ts` — `FightPrediction`
  - `analysis.ts` — `AnalysisMmaBody`, `AnalysisMmaResponse`
  - `index.ts` — re-exports (use `@/types/fight`)

- **`sports/`** — Other sports (boxing, football)
  - `box.ts` — `BoxMatchConfig`, `BoxFighterAnalysis`, `BoxResult`
  - `futbol.ts` — `FutbolMatchConfig`, `FutbolTeamAnalysis`, `FutbolResult`
  - `index.ts` — re-exports (use `@/types/sports`)

- **`history.ts`** — Saved analyses
  - `SportType`, `SavedAnalysis`, `SavedAnalysisData`

- **`stores/`** — Zustand store state shapes
  - `mma.ts` — `MmaAnalysisState`
  - `box.ts` — `BoxAnalysisState`
  - `futbol.ts` — `FutbolAnalysisState`
  - `history.ts` — `HistoryState`
  - `index.ts` — re-exports (use `@/types/stores`)

- **`ui.ts`** — Shared UI (sizes, radius, colors, input config)

## Usage

Prefer importing from the barrel when you need several types from one domain:

```ts
import type { AnalysisMmaBody, FightPrediction } from "@/types/fight";
import type { BoxResult, FutbolResult } from "@/types/sports";
import type { SavedAnalysis, SportType } from "@/types/history";
import type { MmaAnalysisState } from "@/types/stores";
```

For a single type, you can still use the barrel or the concrete file:

```ts
import type { BasicFighterInfo } from "@/types/fight";
// or
import type { BasicFighterInfo } from "@/types/fight/fighter";
```
