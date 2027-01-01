import { useCallback, useEffect, useRef, useState } from 'react';
import type { ArcadeGame } from './ArcadeScreen';
import { ArcadeScreen } from './ArcadeScreen';
import { TouchKeypad } from './TouchKeypad';
import { playDisketteLoad } from '../audio/diskette';
import { unlockAudio } from '../audio/gameSounds';
import type { GameHandle } from './GameViewport';

type Phase = 'catalog' | 'loading' | 'playing';

export type ArcadeCallbacks = {
  onGameSelect?: (game: ArcadeGame) => void;
  onControl?: (control: string) => void;
  onLoadStart?: (game: ArcadeGame) => void;
  onLoadComplete?: (game: ArcadeGame) => void;
  onExitGame?: () => void;
};

type ArcadeCabinetProps = ArcadeCallbacks & {
  games: ArcadeGame[];
};

export function ArcadeCabinet({ games, onGameSelect, onControl, onLoadStart, onLoadComplete, onExitGame }: ArcadeCabinetProps) {
  const [phase, setPhase] = useState<Phase>('catalog');
  const [selectedGame, setSelectedGame] = useState<ArcadeGame | null>(null);
  const [driveActive, setDriveActive] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => readSoundPreference());
  const timer = useRef<number | undefined>(undefined);
  const game = useRef<GameHandle>(null);
  // A game is shown once the disk animation has run and Qt has drawn it.
  const [diskDone, setDiskDone] = useState(false);
  const [gameReady, setGameReady] = useState(false);
  const soundRef = useRef(soundEnabled);

  function selectGame(next: ArcadeGame) {
    window.clearTimeout(timer.current);
    unlockAudio();
    setDiskDone(false);
    setGameReady(false);
    setSelectedGame(next);
    setPhase('loading');
    setDriveActive(true);
    onGameSelect?.(next);
    onLoadStart?.(next);
    playDisketteLoad(!soundRef.current);
    timer.current = window.setTimeout(() => setDiskDone(true), 2100);
  }

  useEffect(() => {
    if (phase !== 'loading' || !diskDone || !gameReady || !selectedGame) return;
    setPhase('playing');
    setDriveActive(false);
    onLoadComplete?.(selectedGame);
  }, [phase, diskDone, gameReady, selectedGame]);

  function powerCycle() {
    window.clearTimeout(timer.current);
    setDriveActive(false);
    setPhase('catalog');
    setSelectedGame(null);
    onExitGame?.();
  }

  const handleExit = useCallback(powerCycle, []);
  const handleGameReady = useCallback(() => setGameReady(true), []);

  function handleKeyInput(key: string, isDown: boolean) {
    if (phase === 'playing') {
      if (key === 'Escape') {
        if (isDown) powerCycle();
        return;
      }
      if (isDown) {
        unlockAudio();
        // iOS only grants motion access from a tap; the game itself switches modes.
        if (key === '*' && selectedGame?.id === 'breakout') requestMotionAccess();
        onControl?.(key);
      }
      game.current?.key(key, isDown);
      return;
    }
    if (!isDown) return;
    if (key === '#') {
      const next = !soundRef.current;
      soundRef.current = next;
      setSoundEnabled(next);
      try {
        window.localStorage.setItem('callback-c64-games:sound-enabled', String(next));
      } catch {
        // Sound preference is optional; it does not affect game input.
      }
      return;
    }
    if (key === 'Escape') {
      if (phase === 'loading') powerCycle();
      return;
    }
    if (phase === 'catalog' && key === 'Enter' && games.length) selectGame(games[0]);
  }

  useEffect(() => {
    function isSupportedKey(key: string) {
      return key.startsWith('Arrow') || key === 'Enter' || key === 'Escape' ||
        key === ' ' || /^[0-9]$/.test(key) || key === '*' || key === '#';
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.target instanceof HTMLElement && event.target.closest('.key') && (event.key === 'Enter' || event.key === ' ')) return;
      if (!isSupportedKey(event.key)) return;
      event.preventDefault();
      if (!event.repeat) handleKeyInput(event.key, true);
    }
    function onKeyUp(event: KeyboardEvent) {
      if (event.target instanceof HTMLElement && event.target.closest('.key') && (event.key === 'Enter' || event.key === ' ')) return;
      if (!isSupportedKey(event.key)) return;
      event.preventDefault();
      handleKeyInput(event.key, false);
    }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [phase, games, selectedGame]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  return (
    <main className="arcade-backdrop">
      <section className="cabinet" aria-label="C64 Callback Games arcade cabinet">
        <header className="cabinet-header">
          <div className="brand-lockup">
            <span className="brand-name">C64 CALLBACK GAMES</span>
            <span className="brand-kicker">A browser arcade cabinet</span>
          </div>
          <div className="header-controls">
            <button
              type="button"
              className="power-cycle"
              onClick={powerCycle}
              data-testid="button-power-cycle"
              aria-label="Reboot and return to game selection"
            >
              reboot
            </button>
            <div className="power-indicator"><span className="power-dot" /> POWER</div>
          </div>
        </header>
        <div className="screen-frame">
          <ArcadeScreen
            games={games}
            selectedGame={selectedGame}
            phase={phase}
            driveActive={driveActive}
            onSelectGame={selectGame}
            onExitGame={handleExit}
            onGameReady={handleGameReady}
            gameRef={game}
          />
        </div>
        <TouchKeypad onKeyInput={handleKeyInput} />
        <footer className="cabinet-footer">A fan-made browser cabinet · independent projects</footer>
      </section>
    </main>
  );
}

function requestMotionAccess() {
  const motion = window.DeviceMotionEvent as (typeof DeviceMotionEvent & { requestPermission?: () => Promise<string> }) | undefined;
  void motion?.requestPermission?.().catch(() => {});
}

function readSoundPreference() {
  try {
    const value = window.localStorage.getItem('callback-c64-games:sound-enabled');
    return value === null ? true : value === 'true';
  } catch {
    return true;
  }
}
