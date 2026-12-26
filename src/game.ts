import type { Draft, Game, GameMode, LeaderRow, Player, Standing } from './types';

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function emptyDraft(): Draft {
  return { scores: {}, order: [] };
}

export function createGame(name: string, mode: GameMode, players: Player[]): Game {
  const now = Date.now();
  return {
    id: newId(),
    name,
    mode,
    players: players.map((player) => ({ ...player })),
    status: 'active',
    createdAt: now,
    entries: [],
    rounds: [],
    draft: emptyDraft(),
  };
}

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function roundNumber(game: Game): number {
  return game.rounds.length + 1;
}

export function totalsFor(game: Game): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const player of game.players) totals[player.id] = 0;

  if (game.mode === 'total') {
    for (const entry of game.entries) {
      totals[entry.playerId] = (totals[entry.playerId] ?? 0) + entry.delta;
    }
  } else {
    for (const round of game.rounds) {
      for (const player of game.players) {
        totals[player.id] = (totals[player.id] ?? 0) + (round.scores[player.id] ?? 0);
      }
    }
  }

  return totals;
}

export function totalFor(game: Game, playerId: string): number {
  return totalsFor(game)[playerId] ?? 0;
}

export function sortedStandings(game: Game): { player: Player; score: number }[] {
  const totals = totalsFor(game);
  return game.players
    .map((player, index) => ({ player, score: totals[player.id] ?? 0, index }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ player, score }) => ({ player, score }));
}

export function standingsFor(game: Game): Standing[] {
  const sorted = sortedStandings(game);
  const top = sorted[0]?.score ?? 0;
  let previousScore: number | null = null;
  let previousRank = 0;

  return sorted.map((row, index) => {
    const rank = previousScore === row.score ? previousRank : index + 1;
    previousScore = row.score;
    previousRank = rank;
    return { ...row, rank, isWinner: row.score === top };
  });
}

export function winnersFor(game: Game): Player[] {
  const sorted = sortedStandings(game);
  const top = sorted[0]?.score ?? 0;
  return sorted.filter((row) => row.score === top).map((row) => row.player);
}

export function hasScore(game: Game): boolean {
  return game.mode === 'total' ? game.entries.length > 0 : game.rounds.length > 0;
}

export function canUndo(game: Game): boolean {
  return game.mode === 'total'
    ? game.entries.length > 0
    : game.draft.order.length > 0 || game.rounds.length > 0;
}

export function buildLeaderboard(games: Game[]): LeaderRow[] {
  const rows = new Map<string, LeaderRow>();

  // Games arrive newest first, so the newest spelling and avatar win.
  for (const game of games) {
    const totals = totalsFor(game);
    const winners = new Set(winnersFor(game).map((player) => player.id));

    for (const player of game.players) {
      const key = normalizeName(player.name);
      const score = totals[player.id] ?? 0;
      const existing = rows.get(key);

      if (existing) {
        existing.games += 1;
        existing.wins += winners.has(player.id) ? 1 : 0;
        existing.best = Math.max(existing.best, score);
      } else {
        rows.set(key, {
          key,
          name: player.name,
          avatar: player.avatar,
          games: 1,
          wins: winners.has(player.id) ? 1 : 0,
          best: score,
        });
      }
    }
  }

  return [...rows.values()].sort(
    (a, b) =>
      b.wins - a.wins ||
      b.best - a.best ||
      b.games - a.games ||
      a.name.localeCompare(b.name),
  );
}

export function formatSigned(value: number): string {
  return value > 0 ? `+${value}` : `${value}`;
}

export function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
    .format(new Date(timestamp))
    .toUpperCase();
}

export function formatDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  const day = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
    .format(date)
    .toUpperCase();
  const time = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
    .format(date)
    .toUpperCase();
  return `${day} / ${time}`;
}

export function modeLabel(mode: GameMode): string {
  return mode === 'total' ? 'TOTAL' : 'ROUNDS';
}
