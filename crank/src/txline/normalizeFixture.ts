export interface Fixture {
  FixtureId: number;
  StartTime: number;
  Participant1: string;
  Participant2: string;
  Participant1IsHome: boolean;
}

export interface MatchInit {
  fixtureId: number;
  kickoffTs: number;
  home: string;
  away: string;
}

export function toMatchInit(f: Fixture): MatchInit {
  return {
    fixtureId: f.FixtureId,
    kickoffTs: f.StartTime,
    home: f.Participant1IsHome ? f.Participant1 : f.Participant2,
    away: f.Participant1IsHome ? f.Participant2 : f.Participant1,
  };
}
