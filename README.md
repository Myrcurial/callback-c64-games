# C64 Callback Games

A mobile-first browser cabinet for independently developed games made for the Commodore Callback. Its 3:4 display follows the games' 480×640 screen proportions inside a 1:2 screen-and-keypad cabinet, while each game's own playfield keeps its original aspect ratio. It works on phones and resized desktop browsers, uses the games' repository icons, and runs as an installable PWA with an offline shell after the first visit.

| Browser render | iOS Safari |
| --- | --- |
| ![C64 Callback Games in a desktop browser](docs/callback-cabinet.jpg) | ![C64 Callback Games in iOS Safari](docs/callback-cabinet-ios.png) |

There is no account or game server. Game state, scores, and sound preference stay in the current browser's local storage.

The games are not rewritten for the web. Each one runs its own Sailfish `GameScreen.qml`, compiled with Qt 6.8.3 for WebAssembly. Their README files describe how each game plays.

The wooden cabinet, control layout, and loading sequence are original fan-made work. This project is not affiliated with Commodore, Perifractic, or the individual game authors. Game names and icons identify their corresponding projects.

## Included games

| Game | Upstream project | Pinned version |
| --- | --- | --- |
| 2048 | [harbour-2048-c64](https://github.com/Myrcurial/harbour-2048-c64) | `v1.0.4` |
| Breakout | [harbour-breakout-c64](https://github.com/Myrcurial/harbour-breakout-c64) | `v1.0.6` |
| Solitaire | [harbour-solitaire-c64](https://github.com/Myrcurial/harbour-solitaire-c64) | `v1.0.3` |
| Space Invaders | [harbour-spaceinvaders-c64](https://github.com/Myrcurial/harbour-spaceinvaders-c64) | `v1.0.3` |

Frogger is listed as pending in `games.lock.json`. Its upstream source and icon are not available yet, so the launcher does not show a placeholder game.

`scripts/sync-games.mjs` copies each game's QML, sounds, icon, and MIT license from the exact commit in `games.lock.json`. The one source change is in Solitaire: its `bottom()` function is renamed because Qt 6 reserves that name.

## Controls

The on-screen keypad sends `1`–`9`, `*`, `0`, and `#` to the running game as key events, so the controls are the ones in each game's README. Arrow keys and Enter on a physical keyboard work as the Callback D-pad and OK. **6** inserts a credit. On the game list, `#` mutes the disk loading sound. **reboot** unloads the game and returns to the list; saved progress stays.

Breakout starts in keypad mode in the browser. Press `*` to switch between keypad and tilt control. The cabinet's keypad guide shows the directional keys and `0 = OK`.

## Run, build, and test

```sh
pnpm install
pnpm run dev        # preview
pnpm run test       # plays all four games in headless Chromium
pnpm run build      # static site in dist/public/
```

The compiled games in `public/qt/` are committed, so the commands above do not need Qt. To change the games, install Qt 6.8.3 (`linux_gcc_64` and `wasm_singlethread`) and Emscripten 3.1.56 under one folder, set `QTWASM_HOME` to it, then run `pnpm run sync:games` and `pnpm run build:qt`. `qt/build.sh` expects `emsdk/`, `qt/`, and a Python `venv/` containing CMake and Ninja in that folder. Use `BASE_PATH=relative` when building for both the GitHub Pages project URL and the custom-domain root.

## License

Qt for WebAssembly is available only under GPLv3 or a commercial license. The compiled games in `public/qt/` therefore include GPLv3 code and must be distributed under GPLv3 terms, with source available. The games' own sources are MIT, which is compatible. See `public/qt/NOTICE.txt`. The Press Start 2P font is covered by the OFL files in `public/fonts/`.

## Hosting

The GitHub Pages URL is `https://myrcurial.github.io/callback-c64-games/`. The `Deploy GitHub Pages` workflow builds the site from `main` and publishes `dist/public/`. It uses relative asset URLs so the same build works at the GitHub Pages project path and at the eventual custom-domain root, `https://callback-c64-games.myrcurial.com/`. The repository's Pages settings use GitHub Actions; a `CNAME` file is not needed for an Actions deployment.

At Gandi, add this DNS record for the subdomain:

| Type | Name | Value |
| --- | --- | --- |
| CNAME | `callback-c64-games` | `myrcurial.github.io` |

After DNS resolves to GitHub Pages, configure `callback-c64-games.myrcurial.com` in the repository's **Settings → Pages**. GitHub can then issue its TLS certificate; enable **Enforce HTTPS** when the certificate is ready.

The first game you open downloads about 19 MB (much less if the host compresses it). The service worker keeps it for later visits.

## Adding a game

1. Add its repository, tag, commit SHA, and icon path to `games.lock.json`.
2. Run `pnpm run sync:games`.
3. Add its sound names to `src/audio/gameSounds.ts` and its tile to `src/App.tsx`.
4. Run `pnpm run build:qt`, add it to `tests/browser.mjs`, and run `pnpm run test`.
