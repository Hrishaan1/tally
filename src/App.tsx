import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { DeviceTop, TabBar } from './components/Device';
import { buildLeaderboard, createGame, emptyDraft, winnersFor } from './game';
import { loadState, saveState } from './storage';
import type { Game, GameMode, Player, StoredState, Tab } from './types';
import { GameView } from './views/GameView';
import { HistoryView } from './views/HistoryView';
import { RanksView } from './views/RanksView';
import { ResultView } from './views/ResultView';
import { SetupView } from './views/SetupView';

export default function App() {
  const [state, setState] = useState<StoredState>(() => loadState());
  const [tab, setTab] = useState<Tab>('play');
  const [result, setResult] = useState<Game | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [liveMessage, setLiveMessage] = useState('');

  useEffect(() => {
    saveState(state);
  }, [state]);

  const announce = useCallback((message: string) => {
    setLiveMessage(message);
  }, []);

  const handleStart = useCallback(
    (name: string, mode: GameMode, players: Player[]) => {
      const game = createGame(name, mode, players);
      setResult(null);
      setDetailId(null);
      setState((prev) => ({ ...prev, active: game }));
      setTab('play');
      announce(`${game.name} started. Enter ${players[0].name}'s score first.`);
    },
    [announce],
  );

  const updateActive = useCallback(
    (updater: (game: Game) => Game, message?: string) => {
      setState((prev) => {
        if (!prev.active) return prev;
        return { ...prev, active: updater(prev.active) };
      });
      if (message) announce(message);
    },
    [announce],
  );

  const finishGame = useCallback(
    (finished: Game) => {
      const done: Game = {
        ...finished,
        status: 'finished',
        finishedAt: finished.finishedAt ?? Date.now(),
        draft: emptyDraft(),
      };
      setState((prev) => ({
        ...prev,
        active: prev.active?.id === done.id ? null : prev.active,
        history: [done, ...prev.history.filter((game) => game.id !== done.id)],
      }));
      setResult(done);
      setDetailId(null);
      setTab('play');

      const winners = winnersFor(done);
      if (winners.length > 1) {
        announce(`Game over. It's a tie between ${winners.map((player) => player.name).join(' and ')}.`);
      } else {
        announce(`Game over. ${winners[0]?.name ?? 'Player'} wins.`);
      }
    },
    [announce],
  );

  const selectTab = (next: Tab) => {
    if (next === 'history') setDetailId(null);
    if (next === 'play' && !state.active) setResult(null);
    setTab(next);
  };

  const openGame = (gameId: string) => {
    setDetailId(gameId);
    setTab('history');
  };

  const resumeGame = () => {
    setDetailId(null);
    setTab('play');
  };

  const newGame = () => {
    setResult(null);
    setDetailId(null);
    setTab('play');
  };

  const detailGame = detailId
    ? state.history.find((game) => game.id === detailId) ?? null
    : null;
  const historyCount = state.history.length;
  const hasActive = state.active !== null;

  let body: ReactNode;

  if (tab === 'play') {
    if (state.active) {
      body = (
        <GameView
          key={state.active.id}
          game={state.active}
          onUpdate={updateActive}
          onFinish={finishGame}
        />
      );
    } else if (result) {
      body = (
        <ResultView
          game={result}
          onNewGame={() => setResult(null)}
          onHistory={() => {
            setResult(null);
            setDetailId(null);
            setTab('history');
          }}
        />
      );
    } else {
      body = (
        <SetupView
          gameNumber={historyCount + 1}
          onStart={handleStart}
          onAnnounce={announce}
        />
      );
    }
  } else if (tab === 'history') {
    body = (
      <HistoryView
        games={state.history}
        detailGame={detailGame}
        hasActiveGame={hasActive}
        onOpen={openGame}
        onBack={() => setDetailId(null)}
        onResume={resumeGame}
        onNewGame={newGame}
      />
    );
  } else {
    body = (
      <RanksView
        rows={buildLeaderboard(state.history)}
        gameCount={historyCount}
        hasActiveGame={hasActive}
        onResume={resumeGame}
        onNewGame={newGame}
      />
    );
  }

  return (
    <div className="stage">
      <div className="device">
        <DeviceTop />
        {body}
        <TabBar tab={tab} hasActive={hasActive} onSelect={selectTab} />
      </div>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>
    </div>
  );
}
