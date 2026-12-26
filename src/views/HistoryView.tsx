import { Deck, Lcd, ScreenHead } from '../components/Device';
import { EmptyState, Scorecard, StandingsList, WinnerBanner } from '../components/ScoreViews';
import { PixelIcon, avatarName } from '../components/PixelIcon';
import { formatDateTime, modeLabel, standingsFor, winnersFor } from '../game';
import type { Game } from '../types';

interface HistoryViewProps {
  games: Game[];
  detailGame: Game | null;
  hasActiveGame: boolean;
  onOpen: (gameId: string) => void;
  onBack: () => void;
  onResume: () => void;
  onNewGame: () => void;
}

export function HistoryView({
  games,
  detailGame,
  hasActiveGame,
  onOpen,
  onBack,
  onResume,
  onNewGame,
}: HistoryViewProps) {
  if (detailGame) {
    return (
      <>
        <Lcd label="Saved game details">
          <div className="screen history-detail">
            <button type="button" className="back-link" onClick={onBack}>
              <PixelIcon name="caretLeft" size={14} />
              ALL GAMES
            </button>

            <ScreenHead
              eyebrow={formatDateTime(detailGame.finishedAt ?? detailGame.createdAt)}
              title={detailGame.name}
              chip={modeLabel(detailGame.mode)}
            />

            <WinnerBanner game={detailGame} compact />

            <section className="result__section" aria-label="Final standings">
              <h2 className="section-title">FINAL STANDINGS</h2>
              <StandingsList game={detailGame} />
            </section>

            <Scorecard game={detailGame} />

            <p className="screen-note">
              {detailGame.mode === 'rounds'
                ? `${detailGame.rounds.length} ROUND${detailGame.rounds.length === 1 ? '' : 'S'} PLAYED.`
                : `${detailGame.entries.length} SCORING ENTR${detailGame.entries.length === 1 ? 'Y' : 'IES'} PLAYED.`}
            </p>
          </div>
        </Lcd>

        <Deck label="History controls">
          <button
            type="button"
            className="hard-key hard-key--primary hard-key--wide"
            onClick={onBack}
          >
            <PixelIcon name="caretLeft" size={16} />
            BACK TO HISTORY
          </button>
        </Deck>
      </>
    );
  }

  return (
    <>
      <Lcd label="Game history">
        <div className="screen history">
          <ScreenHead eyebrow="SAVED GAMES" title="HISTORY" chip={`${games.length}`} />

          {games.length === 0 ? (
            <EmptyState
              icon="clock"
              title="NO GAMES YET"
              body="FINISH A GAME AND IT WILL LAND HERE."
            />
          ) : (
            <ul className="history-list">
              {games.map((game) => {
                const standings = standingsFor(game);
                const winners = winnersFor(game);
                const winnerIds = new Set(winners.map((player) => player.id));
                const tie = winners.length > 1;

                return (
                  <li key={game.id}>
                    <button
                      type="button"
                      className="history-card"
                      onClick={() => onOpen(game.id)}
                    >
                      <span className="history-card__top">
                        <span className="history-card__date">
                          {formatDateTime(game.finishedAt ?? game.createdAt)}
                        </span>
                        <span className="history-card__mode">{modeLabel(game.mode)}</span>
                      </span>

                      <span className="history-card__title">{game.name}</span>

                      <span className="history-card__winner">
                        <PixelIcon name="trophy" size={14} />
                        {tie
                          ? `TIE: ${winners.map((player) => player.name).join(' + ')}`
                          : `${winners[0]?.name ?? 'PLAYER'} WON`}
                      </span>

                      <span className="history-card__scores">
                        {standings.map(({ player, score }) => (
                          <span
                            className={`history-score${winnerIds.has(player.id) ? ' is-winner' : ''}`}
                            key={player.id}
                          >
                            <span className="history-score__avatar">
                              <PixelIcon name={avatarName(player.avatar)} size={18} />
                            </span>
                            <span className="history-score__name">{player.name}</span>
                            <span className="history-score__score">{score}</span>
                          </span>
                        ))}
                      </span>

                      <span className="history-card__more">
                        VIEW SCORECARD
                        <PixelIcon name="caretRight" size={12} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Lcd>

      <Deck label="History controls">
        <button
          type="button"
          className="hard-key hard-key--primary hard-key--wide"
          onClick={hasActiveGame ? onResume : onNewGame}
        >
          <PixelIcon name={hasActiveGame ? 'play' : 'plus'} size={15} />
          {hasActiveGame ? 'RESUME GAME' : 'NEW GAME'}
        </button>
      </Deck>
    </>
  );
}
