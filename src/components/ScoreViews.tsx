import { formatSigned, standingsFor, totalFor, totalsFor, winnersFor } from '../game';
import type { Game } from '../types';
import { PixelIcon, avatarName, type IconName } from './PixelIcon';

export function WinnerBanner({ game, compact = false }: { game: Game; compact?: boolean }) {
  const winners = winnersFor(game);
  const score = winners[0] ? totalFor(game, winners[0].id) : 0;
  const isTie = winners.length > 1;

  return (
    <section className={`winner-banner${compact ? ' winner-banner--compact' : ''}`} aria-label="Winner">
      <div className="winner-banner__trophy">
        <PixelIcon name="trophy" size={compact ? 30 : 62} />
      </div>
      <div className="winner-banner__copy">
        <p className="winner-banner__label">{isTie ? "IT'S A TIE!" : 'WINNER!'}</p>
        <div className="winner-banner__names">
          {winners.map((player) => (
            <span className="winner-banner__name" key={player.id}>
              <span className="winner-banner__avatar">
                <PixelIcon name={avatarName(player.avatar)} size={compact ? 22 : 28} />
              </span>
              {player.name}
            </span>
          ))}
        </div>
        <p className="winner-banner__score">
          {score} <span>PTS</span>
        </p>
      </div>
    </section>
  );
}

export function StandingsList({ game }: { game: Game }) {
  const rows = standingsFor(game);
  const winners = new Set(winnersFor(game).map((player) => player.id));

  return (
    <ol className="standings" aria-label="Final standings">
      {rows.map((row) => {
        const won = winners.has(row.player.id);
        return (
          <li className={`standings__row${won ? ' is-winner' : ''}`} key={row.player.id}>
            <span className="standings__rank" aria-label={`Rank ${row.rank}`}>
              {won ? <PixelIcon name="trophy" size={16} /> : row.rank}
            </span>
            <span className="standings__avatar">
              <PixelIcon name={avatarName(row.player.avatar)} size={24} />
            </span>
            <span className="standings__name">{row.player.name}</span>
            <span className="standings__score">{row.score}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function Scorecard({ game }: { game: Game }) {
  if (game.mode !== 'rounds' || game.rounds.length === 0) return null;
  const totals = totalsFor(game);

  return (
    <section className="scorecard-block" aria-label="Round by round scorecard">
      <h2 className="section-title">SCORECARD</h2>
      <div className="scorecard-wrap" tabIndex={0} role="region" aria-label="Round scores, scroll sideways to see all players">
        <table className="scorecard">
          <thead>
            <tr>
              <th scope="col" className="scorecard__round">
                RND
              </th>
              {game.players.map((player) => (
                <th scope="col" key={player.id} title={player.name}>
                  <span className="scorecard__player">
                    <PixelIcon name={avatarName(player.avatar)} size={18} />
                    <span>{player.name}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {game.rounds.map((round) => (
              <tr key={round.round}>
                <th scope="row" className="scorecard__round">
                  R{round.round}
                </th>
                {game.players.map((player) => (
                  <td key={player.id}>{formatSigned(round.scores[player.id] ?? 0)}</td>
                ))}
              </tr>
            ))}
            <tr className="scorecard__total">
              <th scope="row" className="scorecard__round">
                TOT
              </th>
              {game.players.map((player) => (
                <td key={player.id}>{totals[player.id] ?? 0}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function EmptyState({
  icon,
  title,
  body,
}: {
  icon: IconName;
  title: string;
  body: string;
}) {
  return (
    <div className="empty">
      <div className="empty__art" aria-hidden="true">
        <PixelIcon name={icon} size={44} />
      </div>
      <p className="empty__title">{title}</p>
      <p className="empty__body">{body}</p>
    </div>
  );
}
