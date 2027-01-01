// Plays the built Qt games through the cabinet keypad in headless Chromium.
// Needs `chromium` on PATH; starts its own dev server.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const server = await createServer({ server: { port: 5199, strictPort: false }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0];
const profile = await mkdtemp(join(tmpdir(), 'c64-test-'));
const port = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn('chromium', ['--no-sandbox', '--headless=new', '--disable-dev-shm-usage', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });

try {
  let target;
  for (let i = 0; i < 100 && !target; i++) {
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch { /* starting */ }
    await sleep(200);
  }
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve) => { socket.onopen = resolve; });
  let id = 0;
  const pending = new Map();
  const errors = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description);
    if (message.method === 'Runtime.consoleAPICalled') {
      const text = message.params.args.map((a) => a.value ?? a.description).join(' ');
      if (/TypeError|ReferenceError|is not a|LOAD ERROR/.test(text)) errors.push(text);
    }
    pending.get(message.id)?.(message.result);
  };
  const send = (method, params = {}) => new Promise((resolve) => { pending.set(++id, resolve); socket.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value;
  const until = async (expression, label, ms = 40000) => {
    for (let t = 0; t < ms; t += 200) {
      if (await evaluate(expression)) return;
      await sleep(200);
    }
    throw new Error(`Timed out: ${label}`);
  };
  const tap = async (selector) => {
    const point = await evaluate(`(() => { const r = document.querySelector('${selector}').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
    await sleep(350);
  };
  const key = (name) => tap(`[data-testid="button-key-${name === '*' ? 'star' : name}"]`);
  const saved = async (game) => JSON.parse(await evaluate(`localStorage.getItem('callback-c64-games:qt:${game}:state')`) ?? 'null');
  const picture = async () => (await send('Page.captureScreenshot', { format: 'png' })).data;
  const save = async (name) => process.env.SHOTS && writeFile(join(process.env.SHOTS, `${name}.png`), Buffer.from(await picture(), 'base64'));

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 402, height: 874, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await until('!!document.querySelector(".game-tile")', 'launcher');
  assert.equal(
    await evaluate(`document.querySelector('[data-testid="keypad-guide"]')?.getAttribute('aria-label')`),
    'Directional pad: 7 left, 8 down, 9 right, 5 up. 0 is OK.',
    'keypad guide clearly names the directional keys and OK'
  );

  const load = async (game) => {
    await tap(`[data-testid="button-game-${game}"]`);
    await until('!!document.querySelector(".screen-playing")', `${game} loading`);
    await sleep(500);
  };
  const changes = async (label) => {
    // Sample several times: a blink can be back where it started at any one moment.
    const before = await picture();
    let changed = false;
    for (let i = 0; i < 6 && !changed; i++) {
      await sleep(230);
      changed = (await picture()) !== before;
    }
    assert.ok(changed, label);
  };
  const reboot = async () => {
    await tap('[data-testid="button-power-cycle"]');
    assert.equal(await evaluate('!!document.querySelector("iframe")'), false, 'reboot removes the game');
  };

  await load('2048');
  await save('2048-splash');
  await key('6');
  // A first tile layout can block one direction, so try all four.
  for (const direction of ['7', '9', '5', '8']) await key(direction);
  const puzzle = await saved('2048');
  assert.ok(puzzle.cells.filter(Boolean).length >= 2 && puzzle.undo, '2048: a credit then a direction moves tiles');
  await key('3');
  assert.equal((await saved('2048')).phosphor, true, '2048: 3 toggles phosphor');
  await save('2048-play');
  await reboot();

  await load('solitaire');
  await key('6');
  await key('0');
  await key('7');
  await key('9');
  await key('3');
  await save('solitaire-mono');
  assert.equal((await saved('solitaire')).phosphor, true, 'Solitaire: 3 toggles monochrome');
  await changes('Solitaire: cursor blinks');
  await reboot();

  await load('breakout');
  await key('6');
  // Ready -> playing, then hold 9 and check the paddle travelled.
  await key('0');
  const paddle = async () => { await key('3'); return (await saved('breakout')).paddleX; };
  const start = await paddle();
  const held = await evaluate(`(() => { const r = document.querySelector('[data-testid="button-key-9"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...held, button: 'left', clickCount: 1 });
  await sleep(500);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...held, button: 'left', clickCount: 1 });
  await sleep(400);
  const moved = await paddle();
  assert.ok(moved > start, 'Breakout: holding 9 moves the paddle right');
  // Tilt: the first sample is the neutral pose, later ones steer.
  await key('*');
  for (const x of [0, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4]) {
    await evaluate(`document.querySelector('iframe').contentWindow.c64.sendMotion(${x}, 0)`);
    await sleep(40);
  }
  assert.notEqual(await paddle(), moved, 'Breakout: tilt moves the paddle');
  await key('*');
  await key('0');
  await changes('Breakout: served ball moves');
  await save('breakout-play');
  await key('3');
  const { lives } = await saved('breakout');
  await key('5');
  assert.equal((await saved('breakout')).lives, lives + 3, 'Breakout: 5 adds three lives');
  await reboot();

  await load('spaceinvaders');
  await key('6');
  await key('0');
  await changes('Space Invaders: formation moves');
  await save('spaceinvaders-play');
  await reboot();

  assert.deepEqual(errors, []);
  console.log('All four games load, take keypad input and reboot.');
  socket.close();
} finally {
  chrome.kill();
  await server.close();
  await sleep(300);
  await rm(profile, { recursive: true, force: true });
}
