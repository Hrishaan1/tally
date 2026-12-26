import { Deck, Lcd, ScreenHead } from '../components/Device';
import { EmptyState } from '../components/ScoreViews';
import { PixelIcon, avatarName } from '../components/PixelIcon';
import type { LeaderRow } from '../types';

interface RanksViewProps {
  rows: LeaderRow[];
  gameCount: number;
  hasActiveGame: boolean;
  onResume: () => void;
  onNewGame: () => void;
}

export function RanksView({
  rows,
  gameCount,
  hasActiveGame,
  onResume,
  onNewGame,
}: RanksViewProps) {
  return (
    <>
      <Lcd label="All-time leaderboard">
        <div className="screen ranks">
          <ScreenHead
            eyebrow="ALL-TIME"
            title="RANKS"
            chip={`${gameCount} ${gameCount === 1 ? 'GAME' : 'GAMES'}`}
          />
          <p className="game-help">
            WINS COUNT TIED FIRST PLACES. BEST IS THE HIGHEST FINAL SCORE.
          </p>

          {rows.length === 0 ? (
            <EmptyState
              icon="trophy"
              title="NO CHAMPIONS YET"
              body="FINISH A GAME TO START THE ALL-TIME TABLE."
            />
          ) : (
            <table className="ranks-table" aria-label="All-time player leaderboard">
              <thead>
                <tr>
                  <th scope="col" className="ranks-table__pos">
                    #
                  </th>
                  <th scope="col">PLAYER</th>
                  <th scope="col">GAMES</th>
                  <th scope="col">WINS</th>
                  <th scope="col">BEST</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={row.key} className={index === 0 ? 'is-first' : ''}>
                    <td className="ranks-table__pos">
                      {index === 0 ? <PixelIcon name="trophy" size={15} /> : index + 1}
                    </td>
                    <td>
                      <span className="ranks-player">
                        <span className="ranks-player__avatar">
                          <PixelIcon name={avatarName(row.avatar)} size={20} />
                        </span>
                        <span className="ranks-player__name" title={row.name}>
                          {row.name}
                        </span>
                      </span>
                    </td>
                    <td>{row.games}</td>
                    <td>{row.wins}</td>
                    <td>{row.best}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {rows.length > 0 ? (
            <p className="screen-note">PLAY MORE. CLIMB HIGHER.</p>
          ) : null}
        </div>
      </Lcd>

      <Deck label="Leaderboard controls">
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
