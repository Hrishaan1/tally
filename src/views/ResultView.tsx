import { Deck, Lcd, ScreenHead } from '../components/Device';
import { Scorecard, StandingsList, WinnerBanner } from '../components/ScoreViews';
import { formatDateTime } from '../game';
import type { Game } from '../types';

interface ResultViewProps {
  game: Game;
  onNewGame: () => void;
  onHistory: () => void;
}

export function ResultView({ game, onNewGame, onHistory }: ResultViewProps) {
  return (
    <>
      <Lcd label="Final result">
        <div className="screen result">
          <ScreenHead eyebrow="FINAL SCORE" title={game.name} chip="SAVED" />
          <WinnerBanner game={game} />
          <p className="result__date">{formatDateTime(game.finishedAt ?? game.createdAt)}</p>

          <section className="result__section" aria-label="Final standings">
            <h2 className="section-title">FINAL STANDINGS</h2>
            <StandingsList game={game} />
          </section>

          <Scorecard game={game} />
          <p className="screen-note">SAVED TO HISTORY. NICE GAME.</p>
        </div>
      </Lcd>

      <Deck label="Result actions">
        <div className="deck-row">
          <button
            type="button"
            className="hard-key hard-key--primary hard-key--half"
            onClick={onNewGame}
          >
            NEW GAME
          </button>
          <button type="button" className="hard-key hard-key--half" onClick={onHistory}>
            HISTORY
          </button>
        </div>
      </Deck>
    </>
  );
}
