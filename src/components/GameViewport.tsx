import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { playGameSound } from '../audio/gameSounds';

export type GameHandle = {
  key: (key: string, isDown: boolean) => void;
};

type QtModule = {
  sendKey: (code: number, text: string, down: boolean, repeat: boolean) => void;
  sendMotion: (x: number, y: number) => void;
};

type GameViewportProps = {
  gameId: string;
  title: string;
  visible: boolean;
  onReady: () => void;
  onExit: () => void;
};

// Qt::Key values for the keys the games read.
const qtKeys: Record<string, number> = {
  '*': 0x2a, '#': 0x23, ' ': 0x20, Enter: 0x01000004,
  ArrowLeft: 0x01000012, ArrowUp: 0x01000013, ArrowRight: 0x01000014, ArrowDown: 0x01000015,
};

/** Runs one game's original QML in its own frame; removing the frame powers it off. */
export const GameViewport = forwardRef<GameHandle, GameViewportProps>(function GameViewport(
  { gameId, title, visible, onReady, onExit }, ref,
) {
  const frame = useRef<HTMLIFrameElement>(null);
  const module = () => (frame.current?.contentWindow as (Window & { c64?: QtModule }) | null | undefined)?.c64;

  useImperativeHandle(ref, () => ({
    key(key, isDown) {
      const code = /^[0-9]$/.test(key) ? key.charCodeAt(0) : qtKeys[key];
      if (code === undefined) return;
      module()?.sendKey(code, key.length === 1 ? key : '', isDown, false);
    },
  }), []);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || event.data?.source !== 'c64-game') return;
      if (event.data.type === 'ready' || event.data.type === 'error') onReady();
      if (event.data.type === 'sound') playGameSound(event.data.game, event.data.name);
      if (event.data.type === 'exit') onExit();
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onReady, onExit]);

  useEffect(() => {
    if (visible) frame.current?.contentWindow?.focus();
  }, [visible]);

  useEffect(() => {
    if (gameId !== 'breakout') return;
    // iOS reports gravity with the opposite sign to Android and Qt Sensors.
    const sign = /iPad|iPhone|iPod/.test(navigator.userAgent) ? -1 : 1;
    let last = 0;
    function onMotion(event: DeviceMotionEvent) {
      const gravity = event.accelerationIncludingGravity;
      if (gravity?.x == null || gravity.y == null || event.timeStamp - last < 30) return;
      last = event.timeStamp;
      module()?.sendMotion(sign * gravity.x, sign * gravity.y);
    }
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [gameId]);

  return (
    <iframe
      ref={frame}
      className="game-frame"
      style={{ visibility: visible ? 'visible' : 'hidden' }}
      src={`${import.meta.env.BASE_URL}qt/index.html?game=${gameId}`}
      title={`${title} game screen`}
      allow="accelerometer; autoplay"
    />
  );
});
