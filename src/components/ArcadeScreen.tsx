import { DiskLoading } from './DiskLoading';
import type { Ref } from 'react';
import { GameViewport, type GameHandle } from './GameViewport';

export type ArcadeGame = {
  id: string;
  title: string;
  icon: string;
  descriptor: string;
};

type ArcadeScreenProps = {
  games: ArcadeGame[];
  selectedGame: ArcadeGame | null;
  phase: 'catalog' | 'loading' | 'playing';
  driveActive: boolean;
  onSelectGame: (game: ArcadeGame) => void;
  onExitGame: () => void;
  onGameReady: () => void;
  gameRef: Ref<GameHandle>;
};

export function ArcadeScreen({ games, selectedGame, phase, driveActive, onSelectGame, onExitGame, onGameReady, gameRef }: ArcadeScreenProps) {
  return (
    <div className={`screen-glass screen-${phase}`}>
      <div className="screen-content" data-testid="screen-content">
        {phase === 'loading' && selectedGame ? <DiskLoading gameTitle={selectedGame.title} driveActive={driveActive} /> : null}
        {phase === 'catalog' ? (
          <>
            <div className="screen-eyebrow">Choose a game disk</div>
            <h1 className="screen-title">Callback Arcade</h1>
            <p className="screen-copy">Tap an icon to load.</p>
            <div className="game-list" aria-label="Available games">
              {games.map((game) => (
                <button
                  className="game-tile"
                  key={game.id}
                  type="button"
                  onClick={() => onSelectGame(game)}
                  data-testid={`button-game-${game.id}`}
                  aria-label={`Load ${game.title}`}
                >
                  <img className="game-icon" src={game.icon} alt={`${game.title} repository icon`} />
                  <span className="game-tile-copy">
                    <span className="game-name">{game.title}</span>
                    <span className="game-meta">{game.descriptor}</span>
                  </span>
                  <span className="game-arrow" aria-hidden="true">›</span>
                </button>
              ))}
            </div>
            <div className="screen-footnote">Original indie projects · no affiliation implied</div>
          </>
        ) : null}
      </div>
      {selectedGame ? (
        <div className="game-view" data-testid={`game-view-${selectedGame.id}`}>
          <GameViewport
            key={selectedGame.id}
            ref={gameRef}
            gameId={selectedGame.id}
            title={selectedGame.title}
            visible={phase === 'playing'}
            onReady={onGameReady}
            onExit={onExitGame}
          />
        </div>
      ) : null}
    </div>
  );
}
