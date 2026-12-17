export type CouncilorId = "whisperers" | "coin" | "war" | "faith";

export type ActionMode = "decree" | "interrogate" | "secret_deal" | "accuse";

export type GameOverState = "continue" | "win" | "coup" | "collapse";

export type CouncilorVisibilityStatus =
  | "Guarded"
  | "Loyal"
  | "Plotting"
  | "Neutralized";

export type Season = "Autumn" | "Winter" | "Spring" | "Summer";

export interface RealmStats {
  treasury: number;
  army: number;
  loyalty: number;
  authority: number;
}

export interface BetrayalMeters {
  whisperers: number;
  coin: number;
  war: number;
  faith: number;
}

export interface CouncilArgument {
  councilor_id: CouncilorId;
  councilor_name: string;
  title: string;
  statement: string;
}

export interface TurnAIResponse {
  outcome_summary: string;
  crisis_title: string;
  crisis_description: string;
  council_arguments: CouncilArgument[];
  stat_deltas: RealmStats;
  betrayal_deltas: BetrayalMeters;
  betrayal_clue: string | null;
  game_over: GameOverState;
  epilogue: string | null;
}

export interface SecretIntelEntry {
  id: string;
  turn: number;
  season: Season;
  clue: string;
  implicatedCouncilor?: CouncilorId;
}

export interface CouncilorProfile {
  id: CouncilorId;
  name: string;
  title: string;
  house: string;
  archetype: string;
  status: CouncilorVisibilityStatus;
}

export interface PublicGameState {
  sessionId: string;
  turn: number;
  maxTurns: number;
  season: Season;
  stats: RealmStats;
  lastStatDeltas: RealmStats;
  councilors: CouncilorProfile[];
  outcomeSummary: string;
  crisisTitle: string;
  crisisDescription: string;
  councilArguments: CouncilArgument[];
  intel: SecretIntelEntry[];
  gameOver: GameOverState;
  epilogue: string | null;
  finalBetrayalMeters?: BetrayalMeters;
  traitorRevealed?: CouncilorId | null;
  historyCount: number;
  stateToken?: string;
}

export interface ReignRecord {
  id: string;
  rulerTitle: string;
  turnsSurvived: number;
  outcome: Exclude<GameOverState, "continue">;
  finalStats: RealmStats;
  epilogue: string;
  completedAt: string;
}
