import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PixelIcon, avatarName } from '../components/PixelIcon';
import { Deck, Lcd, ScreenHead } from '../components/Device';
import { newId, normalizeName } from '../game';
import type { GameMode, Player } from '../types';

interface SetupViewProps {
  gameNumber: number;
  onStart: (name: string, mode: GameMode, players: Player[]) => void;
  onAnnounce: (message: string) => void;
}

export function SetupView({ gameNumber, onStart, onAnnounce }: SetupViewProps) {
  const [sessionName, setSessionName] = useState('');
  const [mode, setMode] = useState<GameMode>('total');
  const [players, setPlayers] = useState<Player[]>([]);
  const [draftName, setDraftName] = useState('');
  const [error, setError] = useState('');

  const lcdRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const previousCount = useRef(0);

  useEffect(() => {
    if (players.length > previousCount.current) {
      const scroller = lcdRef.current;
      if (scroller) scroller.scrollTop = scroller.scrollHeight;
    }
    previousCount.current = players.length;
  }, [players.length]);

  const addPlayer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = draftName.trim().replace(/\s+/g, ' ');

    if (players.length >= 8) {
      setError('ROSTER IS FULL (8/8)');
      return;
    }
    if (!name) {
      setError('TYPE A NAME FIRST');
      nameRef.current?.focus();
      return;
    }
    if (players.some((player) => normalizeName(player.name) === normalizeName(name))) {
      setError('THAT NAME IS ALREADY IN');
      nameRef.current?.focus();
      return;
    }

    const used = new Set(players.map((player) => player.avatar));
    let avatar = 0;
    while (used.has(avatar)) avatar += 1;

    const player: Player = { id: newId(), name: name.slice(0, 16), avatar };
    setPlayers((current) => [...current, player]);
    setDraftName('');
    setError('');
    onAnnounce(`${player.name} added.`);
    nameRef.current?.focus();
  };

  const removePlayer = (player: Player) => {
    setPlayers((current) => current.filter((item) => item.id !== player.id));
    setError('');
    onAnnounce(`${player.name} removed.`);
  };

  const startGame = () => {
    if (players.length < 2) return;
    const fallbackName = `GAME ${gameNumber}`;
    onStart(sessionName.trim().replace(/\s+/g, ' ').slice(0, 20) || fallbackName, mode, players);
  };

  const rosterFull = players.length >= 8;
  const rosterHelp =
    players.length === 0
      ? 'ADD 2 TO 8 PLAYERS. TAP X TO REMOVE.'
      : players.length === 1
        ? 'ADD 1 MORE PLAYER TO START.'
        : rosterFull
          ? 'ROSTER FULL (8/8). TAP X TO REMOVE.'
          : 'READY. ADD MORE OR START.';

  const deckNote =
    players.length < 2
      ? `ADD ${2 - players.length} MORE PLAYER${players.length === 0 ? 'S' : ''} TO START`
      : `${players.length} PLAYERS / ${mode === 'total' ? 'TOTAL' : 'ROUNDS'} MODE`;

  return (
    <>
      <Lcd label="New game setup" innerRef={lcdRef}>
        <div className="screen setup">
          <ScreenHead
            eyebrow="NEW GAME"
            title="SET THE TABLE"
            chip={`${players.length}/8`}
          />

          <div className="field">
            <label className="field__label" htmlFor="session-name">
              SESSION NAME <span className="field__aside">OPTIONAL</span>
            </label>
            <input
              id="session-name"
              className="lcd-input"
              type="text"
              value={sessionName}
              onChange={(event) => setSessionName(event.target.value)}
              placeholder={`GAME ${gameNumber}`}
              maxLength={20}
              autoComplete="off"
              enterKeyHint="next"
            />
          </div>

          <fieldset className="mode-field">
            <legend className="field__label">GAME MODE</legend>
            <div className="mode-grid">
              <label className={`mode-card${mode === 'total' ? ' is-selected' : ''}`}>
                <input
                  className="sr-only"
                  type="radio"
                  name="game-mode"
                  value="total"
                  checked={mode === 'total'}
                  onChange={() => setMode('total')}
                />
                <span className="mode-card__name">TOTAL</span>
                <span className="mode-card__desc">ADD OR SUBTRACT</span>
              </label>
              <label className={`mode-card${mode === 'rounds' ? ' is-selected' : ''}`}>
                <input
                  className="sr-only"
                  type="radio"
                  name="game-mode"
                  value="rounds"
                  checked={mode === 'rounds'}
                  onChange={() => setMode('rounds')}
                />
                <span className="mode-card__name">ROUNDS</span>
                <span className="mode-card__desc">SCORE EVERY ROUND</span>
              </label>
            </div>
          </fieldset>

          <form className="add-player" onSubmit={addPlayer} noValidate>
            <label className="field__label" htmlFor="player-name">
              PLAYERS <span className="field__aside">{rosterHelp}</span>
            </label>
            <div className="add-player__row">
              <input
                ref={nameRef}
                id="player-name"
                className="lcd-input"
                type="text"
                value={draftName}
                onChange={(event) => {
                  setDraftName(event.target.value);
                  if (error) setError('');
                }}
                placeholder={rosterFull ? 'ROSTER FULL' : 'PLAYER NAME'}
                maxLength={16}
                autoComplete="off"
                autoCapitalize="words"
                enterKeyHint="done"
                disabled={rosterFull}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'player-error' : undefined}
              />
              <button
                type="submit"
                className="lcd-btn lcd-btn--add"
                disabled={rosterFull}
                aria-label="Add player"
              >
                ADD
              </button>
            </div>
            {error ? (
              <p id="player-error" className="form-error" role="alert">
                ! {error}
              </p>
            ) : null}
          </form>

          {players.length === 0 ? (
            <div className="roster-empty">
              <PixelIcon name="cat" size={24} />
              <span>NO PLAYERS YET</span>
            </div>
          ) : (
            <ul className="roster" aria-label="Players in this game">
              {players.map((player) => (
                <li className="roster__row" key={player.id}>
                  <span className="roster__avatar">
                    <PixelIcon name={avatarName(player.avatar)} size={24} />
                  </span>
                  <span className="roster__name">{player.name}</span>
                  <button
                    type="button"
                    className="roster__remove"
                    onClick={() => removePlayer(player)}
                    aria-label={`Remove ${player.name}`}
                  >
                    <PixelIcon name="close" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <p className="screen-note">EVERY GAME SAVES ON THIS DEVICE.</p>
        </div>
      </Lcd>

      <Deck label="Game controls">
        <p className="deck__note">{deckNote}</p>
        <button
          type="button"
          className="hard-key hard-key--primary hard-key--wide"
          onClick={startGame}
          disabled={players.length < 2}
        >
          START GAME
          <PixelIcon name="caretRight" size={16} />
        </button>
      </Deck>
    </>
  );
}
