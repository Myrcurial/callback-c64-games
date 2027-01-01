// Fetches each game's QML, sounds, icon and license from the commit pinned in
// games.lock.json. Run `pnpm run build:qt` afterwards.
import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lock = JSON.parse(await readFile(resolve(root, 'games.lock.json'), 'utf8'));

// The only source changes, each needed because the web build uses Qt 6.
const patches = {
  // Qt 6 reserves Item.bottom, so Solitaire's bottom() function cannot keep its name.
  solitaire: [['GameScreen.qml', /\bbottom\(/g, 'columnEnd(']],
};

for (const game of lock.games) {
  if (game.status !== 'ready') continue;
  if (!/^[a-f0-9]{40}$/.test(game.commit || '')) throw new Error(`${game.slug}: a full commit SHA is required`);

  const temp = await mkdtemp(join(tmpdir(), `c64-${game.slug}-`));
  const response = await fetch(`https://codeload.github.com/${game.repository}/tar.gz/${game.commit}`);
  if (!response.ok) throw new Error(`${game.slug}: HTTP ${response.status}`);
  await writeFile(join(temp, 'source.tgz'), Buffer.from(await response.arrayBuffer()));
  execFileSync('tar', ['xzf', 'source.tgz', '--strip-components=1'], { cwd: temp });

  const qml = resolve(root, 'qt/games', game.slug);
  const sounds = resolve(root, 'public/qt/sounds', game.slug);
  const assets = resolve(root, 'public/games', game.slug);
  await rm(qml, { recursive: true, force: true });
  await rm(sounds, { recursive: true, force: true });
  await mkdir(assets, { recursive: true });
  await cp(join(temp, 'qml'), qml, { recursive: true });
  await cp(join(temp, 'qml/sounds'), sounds, { recursive: true });
  await cp(join(temp, game.iconSource), join(assets, 'icon.png'));
  await cp(join(temp, 'LICENSE'), join(assets, 'LICENSE'));
  // Sailfish-only wrappers; the host in qt/Main.qml stands in for them.
  for (const path of ['cover', 'pages', 'sounds', 'Sounds.qml', `${game.repository.split('/')[1]}.qml`]) {
    await rm(join(qml, path), { recursive: true, force: true });
  }
  for (const [file, find, replacement] of patches[game.slug] ?? []) {
    const source = await readFile(join(qml, file), 'utf8');
    if (!source.match(find)) throw new Error(`${game.slug}: patch no longer applies to ${file}`);
    await writeFile(join(qml, file), source.replace(find, replacement));
  }
  await rm(temp, { recursive: true, force: true });
  console.log(`${game.slug}: synced ${game.tag} at ${game.commit}`);
}
