import { emptyDraft } from './game';
import type { Game, GameMode, Player, Round, StoredState, TotalEntry } from './types';

const STORAGE_KEY = 'tally.state.v1';

export function emptyState(): StoredState {
  return { version: 1, active: null, history: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toPlayer(value: unknown): Player | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || typeof value.name !== 'string') return null;
  if (typeof value.avatar !== 'number' || !Number.isFinite(value.avatar)) return null;
  return { id: value.id, name: value.name, avatar: value.avatar };
}

function toEntry(value: unknown): TotalEntry | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || typeof value.playerId !== 'string') return null;
  if (typeof value.delta !== 'number' || !Number.isFinite(value.delta)) return null;
  return {
    id: value.id,
    playerId: value.playerId,
    delta: value.delta,
    at: typeof value.at === 'number' ? value.at : 0,
  };
}

function toRound(value: unknown): Round | null {
  if (!isRecord(value)) return null;
  if (typeof value.round !== 'number' || !Number.isFinite(value.round)) return null;
  if (!isRecord(value.scores)) return null;

  const scores: Record<string, number> = {};
  for (const [playerId, score] of Object.entries(value.scores)) {
    if (typeof score === 'number' && Number.isFinite(score)) scores[playerId] = score;
  }

  const order = Array.isArray(value.order)
    ? value.order.filter((id): id is string => typeof id === 'string')
    : Object.keys(scores);

  return {
    round: value.round,
    scores,
    order,
    at: typeof value.at === 'number' ? value.at : 0,
  };
}

function toDraft(value: unknown): { scores: Record<string, number>; order: string[] } {
  if (!isRecord(value) || !isRecord(value.scores)) return emptyDraft();

  const scores: Record<string, number> = {};
  for (const [playerId, score] of Object.entries(value.scores)) {
    if (typeof score === 'number' && Number.isFinite(score)) scores[playerId] = score;
  }

  const order = Array.isArray(value.order)
    ? value.order.filter((id): id is string => typeof id === 'string')
    : Object.keys(scores);

  return { scores, order };
}

function toGame(value: unknown): Game | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || typeof value.name !== 'string') return null;
  if (value.mode !== 'total' && value.mode !== 'rounds') return null;
  if (value.status !== 'active' && value.status !== 'finished') return null;
  if (!Array.isArray(value.players)) return null;

  const players = value.players.map(toPlayer).filter((player): player is Player => player !== null);
  if (players.length < 2) return null;

  const entries = Array.isArray(value.entries)
    ? value.entries.map(toEntry).filter((entry): entry is TotalEntry => entry !== null)
    : [];
  const rounds = Array.isArray(value.rounds)
    ? value.rounds.map(toRound).filter((round): round is Round => round !== null)
    : [];

  return {
    id: value.id,
    name: value.name,
    mode: value.mode as GameMode,
    players,
    status: value.status,
    createdAt: typeof value.createdAt === 'number' ? value.createdAt : Date.now(),
    finishedAt: typeof value.finishedAt === 'number' ? value.finishedAt : undefined,
    entries,
    rounds,
    draft: value.status === 'active' ? toDraft(value.draft) : emptyDraft(),
  };
}

export function loadState(): StoredState {
  if (typeof window === 'undefined') return emptyState();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return emptyState();

    const active = parsed.active ? toGame(parsed.active) : null;
    const history = Array.isArray(parsed.history)
      ? parsed.history
          .map(toGame)
          .filter((game): game is Game => game !== null && game.status === 'finished')
      : [];

    return {
      version: 1,
      active: active && active.status === 'active' ? active : null,
      history,
    };
  } catch {
    return emptyState();
  }
}

export function saveState(state: StoredState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be full or blocked. The app still works for this session.
  }
}
