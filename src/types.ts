export type GameMode = 'total' | 'rounds';

export interface Player {
  id: string;
  name: string;
  avatar: number;
}

export interface TotalEntry {
  id: string;
  playerId: string;
  delta: number;
  at: number;
}

export interface Round {
  round: number;
  scores: Record<string, number>;
  order: string[];
  at: number;
}

export interface Draft {
  scores: Record<string, number>;
  order: string[];
}

export interface Game {
  id: string;
  name: string;
  mode: GameMode;
  players: Player[];
  status: 'active' | 'finished';
  createdAt: number;
  finishedAt?: number;
  entries: TotalEntry[];
  rounds: Round[];
  draft: Draft;
}

export interface StoredState {
  version: 1;
  active: Game | null;
  history: Game[];
}

export type Tab = 'play' | 'history' | 'ranks';

export interface Standing {
  player: Player;
  score: number;
  rank: number;
  isWinner: boolean;
}

export interface LeaderRow {
  key: string;
  name: string;
  avatar: number;
  games: number;
  wins: number;
  best: number;
}
