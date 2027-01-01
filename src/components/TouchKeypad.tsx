import type { PointerEvent } from 'react';

type TouchKeypadProps = {
  onKeyInput: (key: string, isDown: boolean) => void;
};

const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

export function TouchKeypad({ onKeyInput }: TouchKeypadProps) {
  function begin(key: string, event: PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    onKeyInput(key, true);
  }

  function end(key: string) {
    onKeyInput(key, false);
  }

  return (
    <section aria-label="Callback-style touch keypad" className="cabinet-console">
      <div className="console-label">
        <span>Control deck</span>
        <span>Phone keypad</span>
      </div>
      <div className="keypad">
        {keys.map((key) => (
          <button
            key={key}
            type="button"
            className={`key ${key === '0' ? 'key-primary' : ''} ${key === '*' || key === '#' ? 'key-symbol' : ''}`}
            aria-label={`Key ${key}`}
            data-testid={`button-key-${key === '*' ? 'star' : key === '#' ? 'hash' : key}`}
            onPointerDown={(event) => begin(key, event)}
            onPointerUp={() => end(key)}
            onPointerCancel={() => end(key)}
            onLostPointerCapture={() => end(key)}
            onClick={(event) => {
              if (event.detail === 0) {
                onKeyInput(key, true);
                onKeyInput(key, false);
              }
            }}
          >
            <span className="key-text">{key}</span>
          </button>
        ))}
      </div>
      <div className="keypad-hint" aria-hidden="true">D-pad keys: 5 · 7 · 8 · 9</div>
      <div className="home-indicator" aria-hidden="true" />
    </section>
  );
}
