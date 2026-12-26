import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { Deck, Lcd, ScreenHead } from '../components/Device';
import { PixelIcon, avatarName } from '../components/PixelIcon';
import {
  canUndo,
  formatSigned,
  hasScore,
  modeLabel,
  newId,
  roundNumber,
  totalsFor,
} from '../game';
import type { Game } from '../types';

interface GameViewProps {
  game: Game;
  onUpdate: (updater: (game: Game) => Game, message?: string) => void;
  onFinish: (game: Game) => void;
}

type EditTarget =
  | { kind: 'total'; playerId: string }
  | { kind: 'round'; playerId: string; roundIndex: number; roundNo: number; pending: boolean };

export function GameView({ game, onUpdate, onFinish }: GameViewProps) {
  const { players } = game;
  const [activeId, setActiveId] = useState(() => {
    if (game.mode === 'rounds') {
      const nextUnscored = players.find((player) => game.draft.scores[player.id] === undefined);
      if (nextUnscored) return nextUnscored.id;
    }
    return players[0]?.id ?? '';
  });
  const [buffer, setBuffer] = useState('');
  const [sign, setSign] = useState<1 | -1>(1);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);

  const activePlayer = players.find((player) => player.id === activeId) ?? players[0];
  const totals = totalsFor(game);
  const currentRound = roundNumber(game);
  const canEdit = (playerId: string) =>
    game.mode === 'total' ||
    game.draft.scores[playerId] !== undefined ||
    game.rounds.length > 0;

  const clearEntry = () => {
    setBuffer('');
    setSign(1);
  };

  const selectPlayer = (playerId: string) => {
    if (playerId === activeId) return;
    setActiveId(playerId);
    clearEntry();
  };

  const pressDigit = (digit: string) => {
    setBuffer((current) => {
      if (current === '0') return digit;
      if (current.length >= 4) return current;
      return current + digit;
    });
  };

  const backspace = () => {
    setBuffer((current) => current.slice(0, -1));
  };

  const commitEntry = () => {
    const value = sign * (buffer === '' ? 0 : Number(buffer));
    const player = activePlayer;
    clearEntry();

    if (game.mode === 'total') {
      const next = {
        ...game,
        entries: [
          ...game.entries,
          { id: newId(), playerId: player.id, delta: value, at: Date.now() },
        ],
      };
      const currentIndex = players.findIndex((item) => item.id === player.id);
      const nextPlayer = players[(currentIndex + 1) % players.length];
      setActiveId(nextPlayer.id);
      onUpdate(() => next, `${player.name} ${formatSigned(value)}. Next up: ${nextPlayer.name}.`);
      return;
    }

    const draftScores = { ...game.draft.scores, [player.id]: value };
    const order = [...game.draft.order.filter((id) => id !== player.id), player.id];
    const allScored = players.every((item) => draftScores[item.id] !== undefined);

    if (allScored) {
      const roundNo = currentRound;
      const next = {
        ...game,
        rounds: [
          ...game.rounds,
          { round: roundNo, scores: draftScores, order, at: Date.now() },
        ],
        draft: { scores: {}, order: [] },
      };
      setActiveId(players[0].id);
      onUpdate(() => next, `Round ${roundNo} saved. ${player.name} ${formatSigned(value)}.`);
      return;
    }

    const currentIndex = players.findIndex((item) => item.id === player.id);
    let nextPlayer = players[0];
    for (let step = 1; step <= players.length; step += 1) {
      const candidate = players[(currentIndex + step) % players.length];
      if (draftScores[candidate.id] === undefined) {
        nextPlayer = candidate;
        break;
      }
    }
    const next = { ...game, draft: { scores: draftScores, order } };
    setActiveId(nextPlayer.id);
    onUpdate(() => next, `${player.name} ${formatSigned(value)}. Next up: ${nextPlayer.name}.`);
  };

  const undo = () => {
    if (!canUndo(game)) return;
    clearEntry();

    if (game.mode === 'total') {
      const last = game.entries[game.entries.length - 1];
      if (!last) return;
      const player = players.find((item) => item.id === last.playerId);
      const next = { ...game, entries: game.entries.slice(0, -1) };
      setActiveId(last.playerId);
      onUpdate(
        () => next,
        `Undid ${player?.name ?? 'player'}'s ${formatSigned(last.delta)}.`,
      );
      return;
    }

    if (game.draft.order.length > 0) {
      const playerId = game.draft.order[game.draft.order.length - 1];
      const player = players.find((item) => item.id === playerId);
      const oldValue = game.draft.scores[playerId] ?? 0;
      const scores = { ...game.draft.scores };
      delete scores[playerId];
      const next = {
        ...game,
        draft: { scores, order: game.draft.order.slice(0, -1) },
      };
      setActiveId(playerId);
      onUpdate(() => next, `Undid ${player?.name ?? 'player'}'s ${formatSigned(oldValue)}.`);
      return;
    }

    const lastRound = game.rounds[game.rounds.length - 1];
    if (!lastRound) return;
    const playerId = lastRound.order[lastRound.order.length - 1] ?? players[players.length - 1].id;
    const player = players.find((item) => item.id === playerId);
    const oldValue = lastRound.scores[playerId] ?? 0;
    const scores = { ...lastRound.scores };
    delete scores[playerId];
    const next = {
      ...game,
      rounds: game.rounds.slice(0, -1),
      draft: { scores, order: lastRound.order.slice(0, -1) },
    };
    setActiveId(playerId);
    onUpdate(
      () => next,
      `Undid ${player?.name ?? 'player'}'s ${formatSigned(oldValue)}. Round ${lastRound.round} is open again.`,
    );
  };

  const openEdit = (playerId: string) => {
    if (game.mode === 'total') {
      setEditTarget({ kind: 'total', playerId });
      return;
    }
    if (game.draft.scores[playerId] !== undefined) {
      setEditTarget({
        kind: 'round',
        playerId,
        roundIndex: game.rounds.length,
        roundNo: currentRound,
        pending: true,
      });
      return;
    }
    if (game.rounds.length > 0) {
      const lastRound = game.rounds[game.rounds.length - 1];
      setEditTarget({
        kind: 'round',
        playerId,
        roundIndex: game.rounds.length - 1,
        roundNo: lastRound.round,
        pending: false,
      });
    }
  };

  const initialEditValue = (target: EditTarget): number => {
    if (target.kind === 'total') return totals[target.playerId] ?? 0;
    if (target.pending) return game.draft.scores[target.playerId] ?? 0;
    return game.rounds[target.roundIndex]?.scores[target.playerId] ?? 0;
  };

  const saveEdit = (value: number) => {
    if (!editTarget) return;
    const player = players.find((item) => item.id === editTarget.playerId);
    if (!player) {
      setEditTarget(null);
      return;
    }

    if (editTarget.kind === 'total') {
      const current = totals[player.id] ?? 0;
      const delta = value - current;
      clearEntry();
      setActiveId(player.id);
      if (delta === 0) {
        setEditTarget(null);
        return;
      }
      const next = {
        ...game,
        entries: [
          ...game.entries,
          { id: newId(), playerId: player.id, delta, at: Date.now() },
        ],
      };
      onUpdate(() => next, `Edited ${player.name}'s total to ${value}.`);
      setEditTarget(null);
      return;
    }

    if (editTarget.pending) {
      const next = {
        ...game,
        draft: {
          ...game.draft,
          scores: { ...game.draft.scores, [player.id]: value },
        },
      };
      clearEntry();
      onUpdate(
        () => next,
        `Edited ${player.name}'s round ${editTarget.roundNo} score to ${formatSigned(value)}.`,
      );
      setEditTarget(null);
      return;
    }

    const nextRounds = game.rounds.map((round, index) =>
      index === editTarget.roundIndex
        ? { ...round, scores: { ...round.scores, [player.id]: value } }
        : round,
    );
    clearEntry();
    onUpdate(
      () => ({ ...game, rounds: nextRounds }),
      `Edited ${player.name}'s round ${editTarget.roundNo} score to ${formatSigned(value)}.`,
    );
    setEditTarget(null);
  };

  const finishGame = () => {
    setConfirmFinish(false);
    onFinish({
      ...game,
      status: 'finished',
      finishedAt: Date.now(),
      draft: { scores: {}, order: [] },
    });
  };

  const tileSub = (playerId: string): string => {
    if (game.mode === 'total') {
      const entries = game.entries.filter((entry) => entry.playerId === playerId);
      const last = entries[entries.length - 1];
      return last ? `LAST ${formatSigned(last.delta)}` : 'NO SCORES YET';
    }
    const draftScore = game.draft.scores[playerId];
    if (draftScore !== undefined) {
      return `R${currentRound} ${formatSigned(draftScore)} / PENDING`;
    }
    const lastRound = game.rounds[game.rounds.length - 1];
    if (lastRound) return `R${lastRound.round} ${formatSigned(lastRound.scores[playerId] ?? 0)}`;
    return 'NO SCORES YET';
  };

  const editName =
    editTarget?.kind === 'total'
      ? 'EDIT TOTAL'
      : editTarget
        ? `EDIT ROUND ${editTarget.roundNo} SCORE${editTarget.pending ? ' (UNSAVED)' : ''}`
        : '';

  const editPlayer = editTarget
    ? players.find((player) => player.id === editTarget.playerId)
    : undefined;

  const finishWarning =
    game.mode === 'rounds' && game.draft.order.length > 0
      ? `ROUND ${currentRound} IS NOT FINISHED. ${game.draft.order.length} ENTERED SCORE${game.draft.order.length === 1 ? '' : 'S'} WILL BE DROPPED.`
      : '';

  const readoutValue = `${sign < 0 ? '-' : ''}${buffer || '0'}`;

  return (
    <>
      <Lcd fixed label="Scoreboard">
        <div className="game">
          <div className="game__scroll">
            <ScreenHead
              eyebrow={game.mode === 'rounds' ? `ROUND ${currentRound}` : 'QUICK TOTAL'}
              title={game.name}
              chip={modeLabel(game.mode)}
            />
            <p className="game-help">
              {game.mode === 'rounds'
                ? 'SCORE EVERY PLAYER. THE ROUND SAVES ITSELF.'
                : 'TAP A PLAYER. TYPE POINTS. PRESS ADD.'}
            </p>

            <ol className="scoreboard" aria-label="Players and scores">
              {players.map((player) => {
                const isActive = player.id === activePlayer.id;
                const score = totals[player.id] ?? 0;
                return (
                  <li className="score-row" key={player.id}>
                    <button
                      type="button"
                      className={`player-tile${isActive ? ' is-active' : ''}`}
                      aria-pressed={isActive}
                      onClick={() => selectPlayer(player.id)}
                    >
                      <span className="player-tile__avatar">
                        <PixelIcon name={avatarName(player.avatar)} size={26} />
                      </span>
                      <span className="player-tile__info">
                        <span className="player-tile__name">{player.name}</span>
                        <span className="player-tile__sub">{tileSub(player.id)}</span>
                      </span>
                      <span className="player-tile__score">{score}</span>
                    </button>
                    {canEdit(player.id) ? (
                      <button
                        type="button"
                        className="edit-key"
                        onClick={() => openEdit(player.id)}
                        aria-label={
                          game.mode === 'total'
                            ? `Edit ${player.name}'s total`
                            : `Edit ${player.name}'s last score`
                        }
                      >
                        <span aria-hidden="true">EDIT</span>
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="readout">
            <div className="readout__who">
              <span className="readout__avatar">
                <PixelIcon name={avatarName(activePlayer.avatar)} size={24} />
              </span>
              <span className="readout__label">
                <span className="readout__kicker">
                  {game.mode === 'rounds' ? `ROUND ${currentRound} SCORE` : 'POINTS'}
                </span>
                <span className="readout__name">{activePlayer.name}</span>
              </span>
            </div>
            <div className="readout__value" aria-hidden="true">
              {readoutValue}
              <span className="readout__cursor">_</span>
            </div>
            <span className="sr-only" aria-live="polite">
              Score for {activePlayer.name}: {readoutValue}
            </span>
          </div>
        </div>
      </Lcd>

      <Deck label="Score entry keys" variant="game">
        <div className="game-controls">
          <div className="keypad" role="group" aria-label="Number pad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                className="hard-key hard-key--num"
                onClick={() => pressDigit(digit)}
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              className="hard-key hard-key--num hard-key--sign"
              onClick={() => setSign((current) => (current < 0 ? 1 : -1))}
              aria-label="Switch between plus and minus"
            >
              {sign < 0 ? '-' : '+'}
            </button>
            <button
              type="button"
              className="hard-key hard-key--num"
              onClick={() => pressDigit('0')}
            >
              0
            </button>
            <button
              type="button"
              className="hard-key hard-key--num"
              onClick={backspace}
              aria-label="Backspace"
            >
              <PixelIcon name="backspace" size={22} />
            </button>
          </div>

          <div className="keypad-actions">
            <button
              type="button"
              className="hard-key hard-key--add"
              onClick={commitEntry}
              aria-label={`Add score for ${activePlayer.name}`}
            >
              <span>ADD</span>
              <PixelIcon name="check" size={18} />
            </button>
            <button
              type="button"
              className="hard-key hard-key--undo"
              onClick={undo}
              disabled={!canUndo(game)}
              aria-label="Undo last entry"
            >
              UNDO
            </button>
            <button
              type="button"
              className="hard-key hard-key--finish"
              onClick={() => setConfirmFinish(true)}
              disabled={!hasScore(game)}
            >
              FINISH
            </button>
          </div>
        </div>
      </Deck>

      {editTarget && editPlayer ? (
        <EditScoreModal
          kicker={editName}
          playerName={editPlayer.name}
          playerAvatar={editPlayer.avatar}
          initialValue={initialEditValue(editTarget)}
          onSave={saveEdit}
          onCancel={() => setEditTarget(null)}
        />
      ) : null}

      {confirmFinish ? (
        <FinishConfirmModal
          warning={finishWarning}
          onConfirm={finishGame}
          onCancel={() => setConfirmFinish(false)}
        />
      ) : null}
    </>
  );
}

interface EditScoreModalProps {
  kicker: string;
  playerName: string;
  playerAvatar: number;
  initialValue: number;
  onSave: (value: number) => void;
  onCancel: () => void;
}

function EditScoreModal({
  kicker,
  playerName,
  playerAvatar,
  initialValue,
  onSave,
  onCancel,
}: EditScoreModalProps) {
  const [digits, setDigits] = useState(String(Math.abs(initialValue)));
  const [sign, setSign] = useState<1 | -1>(initialValue < 0 ? -1 : 1);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const input = inputRef.current;
    if (input) {
      input.focus();
      input.select();
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (digits === '') {
      setError('ENTER A NUMBER FIRST');
      inputRef.current?.focus();
      return;
    }
    onSave(sign * Number(digits));
  };

  const handleBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onCancel();
  };

  return (
    <div className="modal-backdrop" onMouseDown={handleBackdrop}>
      <div
        className="modal-panel dot-lcd-bg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-title"
      >
        <p className="modal-kicker">{kicker}</p>
        <h2 className="modal-title" id="edit-title">
          {playerName}
        </h2>
        <div className="modal-player">
          <span className="modal-player__avatar">
            <PixelIcon name={avatarName(playerAvatar)} size={24} />
          </span>
          <span className="modal-player__hint">ENTER THE NEW VALUE</span>
        </div>

        <form onSubmit={submit} noValidate>
          <label className="sr-only" htmlFor="edit-score-input">
            Score for {playerName}
          </label>
          <div className="edit-value">
            <button
              type="button"
              className="edit-sign"
              onClick={() => setSign((current) => (current < 0 ? 1 : -1))}
              aria-label="Switch between plus and minus"
            >
              {sign < 0 ? '-' : '+'}
            </button>
            <input
              ref={inputRef}
              id="edit-score-input"
              className="edit-input"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              maxLength={4}
              value={digits}
              onChange={(event) => {
                const clean = event.target.value.replace(/[^0-9]/g, '').slice(0, 4);
                setDigits(clean.replace(/^0+(?=\d)/, ''));
                if (error) setError('');
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'edit-error' : undefined}
            />
          </div>
          {error ? (
            <p id="edit-error" className="modal-error" role="alert">
              ! {error}
            </p>
          ) : null}
          <div className="modal-actions">
            <button type="button" className="modal-btn" onClick={onCancel}>
              CANCEL
            </button>
            <button type="submit" className="modal-btn modal-btn--primary">
              SAVE
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function FinishConfirmModal({
  warning,
  onConfirm,
  onCancel,
}: {
  warning: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const handleBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onCancel();
  };

  return (
    <div className="modal-backdrop" onMouseDown={handleBackdrop}>
      <div
        className="modal-panel dot-lcd-bg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="finish-title"
      >
        <p className="modal-kicker">FINAL WHISTLE</p>
        <h2 className="modal-title" id="finish-title">
          END GAME?
        </h2>
        <p className="modal-sub">THE GAME SAVES TO HISTORY. TOP SCORE WINS.</p>
        {warning ? (
          <p className="modal-warning" role="alert">
            ! {warning}
          </p>
        ) : null}
        <div className="modal-actions modal-actions--stack">
          <button type="button" className="modal-btn modal-btn--primary" onClick={onConfirm}>
            END GAME &amp; SEE WINNER
          </button>
          <button ref={cancelRef} type="button" className="modal-btn" onClick={onCancel}>
            KEEP PLAYING
          </button>
        </div>
      </div>
    </div>
  );
}
