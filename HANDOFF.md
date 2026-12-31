# HANDOFF

Read this file at the start of a session. A unit is not done until this file matches the tree. When a unit lands: take it off **Open** when that list exists, rewrite the top index when this file has one, mark **Landed**, and leave a short live-check line when the item named one. Mark **Live-checked** only after Meat Bag says the check passed. When Meat Bag asks for the open list, and again before the next item, name any landed unit whose live check is still unconfirmed and wait for passed, failed, or skip for now. Rule: `.cursor/rules/handoff.mdc`.

Session notes. A later Clanker has no chat. `spec/` is the source of truth. Player-facing manual: landing TUI through xterm.js. Manual source files today: `docs/md/`. Landing: `docs/index.html`. Players do not use `docs/manual.html`. Meat Bag said skip it.

## Goal

Ctrl-Die is a fully terminal-style website. The landing page is a rich TUI drawn through xterm.js, with an ANSI/ASCII logo, a 2048 / Brogue / NetHack / Tetris menu, and a manual whose first tab is Help. 2048 is Ctrl-Die's own silent TTY rewrite, rebuilt to WASM. NetHack is vanilla NetHack 5.0 rebuilt to WASM with `win/tty`. Brogue is Brogue CE rebuilt to WASM with `TERMINAL=YES`. Tetris is brenns10/tetris rebuilt to WASM as a silent ncurses build. Ctrl-Die bridges each game to vendored xterm.js with its own PTY bridge. Saves persist in IndexedDB through IDBFS. The player can switch games and return to the landing TUI at any time.

## Current state

Landing TUI, player manual, Clanker harness, vendored xterm.js 6.0.0, inner CRT bezel, CRT control strip, vendored PixiJS 8.24.0, vendored Tabler Icons 3.63.0, silent TTY WASM builds of 2048 (Ctrl-Die rewrite), NetHack 5.0.1 (`win/tty`), Brogue CE 1.16 (`TERMINAL=YES`), and Tetris (brenns10/tetris, ncurses), our PTY bridge, and IDBFS saves. Corresponding source and each game's license ship under `docs/vendor/`. Players open the manual with `m` or `?` on the landing menu. Help is the first tab. `docs/manual.html` stays in the tree for Clankers. The landing does not link there. The landing TUI sits in a CSS CRT bezel. On a wide desktop the monitor keeps one width on every page, sized to Brogue 100×34, so 2048, NetHack, Brogue, and Tetris stay fully visible. Landing, manual, Help, and Settings use that same case. The left and right case edges show, and the leftover width is a PixiJS server-rack and computer room with faint clouds and blinking lights. A narrow viewport still fills the visual viewport. The plastic frame is thicker, and the TUI text sits in from the inner glass edge. The bottom of the bezel has five plastic keys, left to right: home, Help, Settings, VFX, and degauss. On a desktop, hover shows Home, Help, Settings, VFX, or Degauss. VFX has an off face and an on face. Degauss shears the image inside the glass and plays a short Web Audio thunk. The bezel stays still. Help and Settings open box-drawing modals drawn through a second xterm.js surface. Those modals use 256-color 234 background and 252 text so they read as a layer over the #0c0c0c glass.

`docs/index.html` is the TUI host (`body.tui`, `.crt-rack`, `.crt-monitor`, `.crt-screen`, `#terminal`, `#modal`, `.crt-strip`). It loads `docs/vendor/xterm/xterm.css`, `docs/css/site.css`, `docs/vendor/xterm/xterm.js`, `docs/vendor/pixi/pixi.min.js`, `docs/js/harness.js`, `docs/js/pty.js`, `docs/js/crt.js`, and `docs/js/tui.js`. `docs/js/tui.js` draws the approved four-dice logo, menu, and the player manual. `2` / `b` / `n` / `t` start a game through `docs/js/pty.js`. Games fill two columns top to bottom in alphabetical order: 2048 and Brogue, then NetHack and Tetris. The manual sits alone in the third column. Columns are spaced evenly under the logo. Menu items, hints, and Manual sit inside the solid white of the logo's bottom line. Highlight starts at the prefix letter and uses one width for every item. Arrows and `hjkl` move: 2048, Brogue, NetHack, Tetris, `m` manual. Enter opens the selected entry. Hover highlights the menu entry under the pointer. Clicking a menu entry selects and opens it, the same as moving there and pressing Enter. Landing mouse stays on the menu; a running game owns the pointer. After Home, landing mouse works again. `?` and `m` open the manual on the Help tab. On the manual, arrows and `hjkl` move between Help and the six `docs/md/` pages. Click a tab to open it. Esc or `q` returns to the menu. While a game runs, that game owns the keys. Help on the bezel opens the manual modal over the game; a second Help click, Esc, or q closes it and returns to the game. Settings opens the settings modal; a second Settings click closes it. Opening the other modal switches. Quit or save inside the game returns to the menu. Home on the bezel also returns to the menu. The 80×32 landing terminal stays. Landing, 2048, NetHack, Brogue, and Tetris share one scale so the glyphs keep their desktop shape and the whole current grid stays in the glass. 2048 and Tetris run at 40×24 so those boards fit in the glass. The font stays 15; a grid that does not fit is scaled, not given a new font size. Opening or closing the keyboard does not stretch or squash the letters. A game keeps its own cols×rows. The CRT follows the visual viewport, so the keyboard does not cover the play area. `docs/js/crt.js` draws VFX with PixiJS, draws the rack room on `.crt-rack`, and runs degauss. `docs/js/harness.js` is the Clanker test harness: open `?harness`, then `window.ctrlDieHarness`. `docs/manual.html` loads `docs/vendor/marked/marked.min.js` and `docs/js/manual.js`. `docs/js/manual.js` `pages` lists `overview`, `tui`, `games`, `saves`, `site`, `licenses`. Players do not use that HTML page. `docs/css/site.css` styles the TUI host, the inner CRT bezel, the control strip, and the HTML manual shell. `docs/vendor/` holds `marked/`, `xterm/` (`@xterm/xterm` 6.0.0, MIT), `pixi/` (PixiJS 8.24.0, MIT), `tabler/` (Tabler Icons 3.63.0, MIT), `2048/`, `nethack/`, `brogue/`, and `tetris/`. `docs/NOTICE.txt` and `docs/LICENSE.txt` are the Pages license files (`.txt` so a browser shows them). `docs/md/licenses.md` is the manual licenses page. `Justfile` recipes: `default`, `docs`, `run`. Both serve recipes run `python -m http.server 8000 --directory docs`. No `package.json`. `docs/CNAME` is `ctrl-die.stupid.systems`. `README.md` points at the landing TUI.

## Shipped

- Docs skeleton, spec, Justfile, SPL-1.0, and vendored marked: shipped.
- Vanilla HTML/CSS/JS on the current site (`docs/index.html`, `docs/manual.html`, `docs/js/manual.js`, `docs/css/site.css`, no bundler, no `package.json`): shipped. Keep that constraint on every later item.
- GitHub Pages already serves `/docs` (`spec/site.md`). Custom domain `ctrl-die.stupid.systems` is in `docs/CNAME`. Public DNS already has a CNAME to `iamtew.github.io`. The site serves at https://ctrl-die.stupid.systems. Enforce HTTPS is on in Pages settings. HTTP requests redirect to HTTPS. Leave `docs/CNAME` alone.
- Spec now matches the TTY WASM path: `spec/games.md`, `spec/tui.md`, `spec/saves.md`, `spec/site.md`, `spec/INDEX.md`.
- License and corresponding-source rules: Ctrl-Die stays SPL-1.0; 2048 is Ctrl-Die code and stays SPL-1.0; NetHack stays NGPL; Brogue CE stays AGPL-3.0; Tetris stays BSD-3-Clause; do not stamp SPL-1.0 on vendored game files; corresponding source for the games ships under `/docs`. `docs/NOTICE.txt`, `docs/LICENSE.txt`, `docs/md/licenses.md`, `docs/vendor/2048/`, `docs/vendor/nethack/`, `docs/vendor/brogue/`, `docs/vendor/tetris/`.
- Clanker harness: `docs/js/harness.js`. Open the landing with `?harness`. `ctrlDieHarness.type()`, `key()`, `read()`, `flush()`, `ready()`, `attach()`. Arrow keys follow xterm application cursor mode, so Tetris sees the same SS3 bytes a Meat Bag key sends. Not a player surface.
- Vendored xterm.js: `@xterm/xterm` 6.0.0 in `docs/vendor/xterm/` (`xterm.js`, `xterm.css`, `LICENSE`). Current stable release as of this session. No CDN.
- Landing TUI: `docs/index.html` + `docs/js/tui.js`. Approved four-dice logo, menu, combined manual. Keys `2` `b` `n` `t` arrows `hjkl` Enter `?` Esc `q`. Games fill two columns top to bottom: 2048 and Brogue, then NetHack and Tetris. The manual sits alone in the third column under the logo. Highlight starts at the letter and uses one width. The menu block sits inside the logo's white bar. Arrows and `hjkl` select 2048, Brogue, NetHack, Tetris, and the manual. Enter opens the selected entry. Hover highlights a menu entry. Click opens that entry. `2`, `b`, `n`, and `t` start the matching TTY WASM game.
- Player manual: TUI screen in `docs/js/tui.js`. Meat Bag approved `m` as the key that opens it. Help is the first tab. Later pages are `docs/md/` `overview`, `tui`, `games`, `saves`, `site`, `licenses`. Arrows and `hjkl` move. Click a tab. Esc or `q` returns. Players do not use `docs/manual.html`.
- CRT bezel: inner bezel drawn in CSS around the landing xterm.js surface. No image files. Outer monitor cut off by the page. Later replaced on a wide desktop by the narrow bezel and rack background.
- Narrow bezel and rack background: desktop CRT keeps one width sized to Brogue 100 columns, side case edges show, leftover width is a layered PixiJS server-rack and computer room with faint clouds and blinking lights. Phone still fills the visual viewport. Landing stays 80×32 inside that same case.
- CRT control strip: home, Help, Settings, VFX on/off with vendored PixiJS 8.24.0, and degauss. VFX starts off. Themes: Teal, Amber, Green. The VFX key has an off face and an on face. Desktop hover names Home, Help, Settings, VFX, and Degauss. Degauss shears the image inside the glass, plays a short CRT degauss sound, and turns VFX on if it is off. The bezel stays still. Home stops a running game and returns to the landing menu without reloading the page. Help opens the manual modal. Settings picks a VFX theme or clears IndexedDB saves after asking. The keys are round plastic nubs with vendored Tabler Icons.
- Phone layout: the CRT fills the visual viewport. Landing, 2048, NetHack, Brogue, and Tetris share one scale, so the glyphs keep their desktop shape and the whole current grid stays on screen. The on-screen keyboard shrinks the CRT, and the same fit runs again without stretching.
- TTY WASM games, PTY bridge, IDBFS saves, and corresponding source: shipped. See those items below.

## Traps

- `spec/` is the source of truth. `spec/games.md` allows our TTY WASM builds of 2048 (Ctrl-Die rewrite), vanilla NetHack 5.0 (`win/tty`), Brogue CE (`TERMINAL=YES`), and Tetris (silent ncurses), bridged to vendored xterm.js with our own PTY bridge.
- Do not invent features, IndexedDB names, logo art, or help copy that Meat Bag did not decide.
- Display path: rebuild vanilla NetHack 5.0 with `win/tty` and Brogue CE with `TERMINAL=YES` to WASM, then bridge to vendored xterm.js. Write our own PTY bridge to xterm.js. Study JNetHack-Web and Rogoweb; do not copy their code. Do not vendor xterm-pty unless Meat Bag later asks.
- Ignore versions with audio. Use silent TTY builds of 2048, NetHack, Brogue, and Tetris. Game builds stay silent. The degauss key plays a short Web Audio thunk; that is not game audio.
- `guillaumebrunerie/nethackweb` and `brturn/BrogueCE` branch `brogue-js` (BrogueJS) are no longer the display path. Do not vendor nethackweb React or BrogueJS canvas as the player display.
- Official NetHack `CROSS_TO_WASM` is not this path.
- Saves still persist in IndexedDB via IDBFS. Do not invent a second save store.
- Settings Clear stops a running game, waits for the IDB sync, then deletes `/2048-idb`, `/nethack-idb`, `/brogue-idb`, and `/tetris-idb`. Brogue's `IDBFS.dbs` is a plain object. NetHack's and Tetris's are Maps. Close them before `deleteDatabase`.
- Brogue CE is AGPL-3.0. NetHack is NGPL. Ctrl-Die SPL-1.0 does not relicense either game. Keep each game's license with the vendored files. Do not stamp SPL-1.0 on game files.
- Corresponding source for 2048, NetHack, Brogue, and Tetris ships with the site under `/docs`, so GitHub Pages can serve it beside the WASM. Meat Bag: if we keep Brogue source, also keep NetHack source. Tetris source ships the same way. 2048 source is Ctrl-Die code.
- Fully client-side. Vanilla HTML, CSS, and JS only. No TypeScript, no bundler, no framework, no `package.json`. Vendor every third-party file. No CDNs.
- Everything the player sees is drawn through xterm.js (`spec/tui.md`, `AGENTS.md`), including the player-facing manual.
- Players do not use `docs/manual.html`. Skip it as a player path. The file may stay in the tree unless deleting it is the smallest correct change.
- GitHub Pages publishes `/docs`. `docs/.nojekyll` is already there. Enforce HTTPS is on. Leave `docs/CNAME` alone.
- Serve with `just docs` or `just run` (same files). Open http://localhost:8000/. Do not start a second server on that port. `file://` cannot fetch the manual markdown (`docs/js/manual.js`).
- Clanker harness is `docs/js/harness.js`. Open `http://localhost:8000/?harness`. Call `ctrlDieHarness.type()`, `key()`, `flush()`, then `read()`. Not a player surface. There is no Justfile test recipe. Prove a change by serving `docs/`, using the page, and using the harness.
- Product copy that ships belongs in `spec/` and `docs/md/`. This file is session notes.
- Ctrl-Die is SPL-1.0. Keep each vendored tree's own LICENSE beside it, as `docs/vendor/marked/LICENSE.md` already does. Do not stamp SPL-1.0 on game files.
- Help-screen copy lives on the Help tab of the manual. Keep the start, leave, and switch-game words. Bezel Help and Settings lines were added when those keys shipped.
- Logo art is approved. Use the four-dice mark in the Logo art item: four square dice above the wordmark, faces 1, 3, 4, 6. Same ANSI colors. Box-drawing frames. Side shade like the wordmark. Keep the pips separate so each face reads.
- Meat Bag approved `m` as the key that opens the player manual in the landing TUI. `?` opens that same manual on the Help tab.
- CRT bezel is shipped. Draw it in code. No image files. Bottom control strip is shipped. See CRT control strip.
- Narrow bezel and rack background is shipped. Draw the case and the rack in code. No image files. See Narrow bezel and rack background.
- PixiJS is vendored at `docs/vendor/pixi/` (8.24.0, MIT). No CDN. No `package.json`.
- Tabler Icons are vendored at `docs/vendor/tabler/` (3.63.0, MIT). Each icon keeps its own LICENSE copy. No CDN.
- Landing, help, and the manual hide the idle xterm.js cursor: `clearScreen()` in `docs/js/tui.js` writes `ESC[?25l`. Games write `ESC[?25h` in `startGame` and `docs/js/pty.js`. Brogue hides its own cursor. NetHack shows a block at prompts such as Who are you. Meat Bag asked to drop the blue mark on the leave lines. Drawn hints say `Esc`. `q` still leaves. LCD subpixel AA still painted a blue fringe on the `E` of that line. Shell screens set `.xterm-rows` opacity to 0.999 in `docs/css/site.css` so the browser uses grayscale AA. A running game keeps the default raster (`body.game-running`). Edge still painted a blue caret from the focused helper textarea: under Esc on the landing, and below the box in Help and Settings. Opacity 0, a transparent caret, and clip-path did not stop that paint. CDP screenshots also miss it; an X11 window grab shows it. Chromium does not paint that blob. A zero font size did not hide the caret; Edge parked the same blob at the top-left of the glass. Leaving a running game writable still painted that blob beside the NetHack cursor. `docs/js/tui.js` sets the shell, modal, and game helper textarea `readOnly` so Edge has no caret to paint. The field still takes keys, paste, and composition input.

Order: vendor xterm.js, then landing TUI (logo and help copy are approved), then player manual in that TUI, then CRT bezel padding, then rebuild the TTY WASM games and write our own PTY bridge to xterm.js, then IDBFS saves, then switch and return, then CRT control strip. Keys: `n` NetHack, `b` Brogue, `h j k l` and arrows move, Enter starts, `?` or `m` opens the manual on Help, Esc or `q` leave a screen. Players do not use `docs/manual.html`. nethackweb and BrogueJS are not the display path. Do not vendor xterm-pty unless Meat Bag later asks. The CRT control strip is the decided way back to the home menu from a game. Help on that strip opens the manual modal, including during a game.

## Vendor xterm.js

Shipped. `@xterm/xterm` 6.0.0, the current stable release when this landed.

`docs/vendor/xterm/` holds `xterm.js`, `xterm.css`, and `LICENSE` from that npm tarball. The `sourceMappingURL` comment is stripped so the browser does not request a missing `.map`. `docs/index.html` loads those files with a relative path. No CDN. marked stays in `docs/vendor/marked/`. Do not vendor xterm-pty unless Meat Bag later asks. The PTY bridge is our own code in `docs/js/`.

**Files:** `docs/vendor/xterm/`. `docs/index.html` loads the vendored script and CSS. Not `docs/vendor/marked/`. Not `docs/CNAME`. Not `spec/`.

**Tests:** After `just docs`, the served page's network log shows xterm.js loaded from this origin under `docs/vendor/xterm/`, and no request to a CDN.

Rejected. Do not bring these back:

- Loading xterm.js from a CDN
- Adding npm, a bundler, or `package.json` to fetch it
- Vendoring xterm.js by editing `docs/vendor/marked/`
- Vendoring xterm-pty unless Meat Bag later asks

## Landing TUI

Shipped. `n`, `b`, `t`, and Enter start a game.

`docs/index.html` is the TUI host. `docs/js/tui.js` draws the approved four-dice logo, the menu, and the combined manual through vendored xterm.js. `2`, `b`, `n`, and `t` pick and start a game. Games fill two columns top to bottom in alphabetical order: 2048 and Brogue, then NetHack and Tetris. The manual sits alone in the third column. Columns are spaced evenly under the logo. Menu items, hints, and Manual sit inside the solid white of the logo's bottom line. Extra columns use the same letter key, spacing, and highlight as the first column. The highlight starts at the prefix letter and uses one width for every item. Arrows and `hjkl` move through 2048, Brogue, NetHack, Tetris, and `m` manual. Enter opens the selected entry. Hover highlights the entry under the pointer. Clicking a menu entry selects and opens it. Landing mouse does not run while a game is on screen. Returning to the menu turns xterm mouse tracking and application cursor keys off so landing clicks and arrows work again. `?` opens the manual on Help. Esc or `q` leaves the manual. The landing does not link to `docs/manual.html`.

**Files:** `docs/index.html`, `docs/js/tui.js`, `docs/css/site.css`, `docs/vendor/xterm/`. Not `docs/manual.html` as the player manual. Not `docs/CNAME`.

**Tests:** After `just docs`, http://localhost:8000/ draws through xterm.js and shows the approved four-dice logo and this menu, with the manual alone in the third column under the logo:

```
   2  2048                    n  NetHack                m  manual
   b  Brogue                  t  Tetris
```

The first letter sits on the first white `█` of the logo bar. The Manual highlight ends on the white bar. Harness: `?harness`, then `?` or `m`, `read()` shows Help as the first tab, Esc. `2`, `n`, `b`, and `t` still start a game. Click each menu entry and confirm it opens. After a game, Home returns to the menu and a menu click still opens an entry. Brogue Menu click still works.

Rejected. Do not bring these back:

- Keeping the current HTML marketing landing as the play surface
- Drawing the menu in HTML widgets beside or instead of xterm.js
- Menu entries the spec does not name
- Sending the player to `docs/manual.html` for help or the manual
- Inventing a second logo mark or a second ANSI palette
- The earlier wordmark-only logo
- Rewriting the approved help copy
- Putting TUI code in `docs/js/manual.js`

## CRT bezel

Shipped. Bottom control strip is shipped. See CRT control strip.

`docs/index.html` wraps `#terminal` in `.crt-screen`. `docs/css/site.css` paints `body.tui` as the inner CRT plastic, cut off by the page edges, and draws only the recessed inner glass. Colors stay on the Ctrl-Die look: screen `#0c0c0c`, plastic from `#111` / `#171717`, inner lip tinted with accent `#008080`. Meat Bag asked for a thicker bezel and more padding between the TUI text and the inner glass edge. The bottom of the bezel holds the control strip. The page does not scroll. `docs/js/tui.js` keeps the 80×32 landing terminal. Landing, 2048, NetHack, Brogue, and Tetris share one fit: measure the current grid at font 15, then apply one scale so the whole grid stays in the glass and the glyphs keep their shape. A game keeps its own cols×rows. `visualViewport` sizes the CRT so the phone keyboard does not cover the play area. A click on the bezel refocuses the terminal. Meat Bag decided the landing TUI needs padding drawn in code as an old CRT monitor bezel. No image files. The outer edge of the monitor is cut off by the page edges. Only the inner bezel edges are drawn.

**Inner bezel padding**

- A Meat Bag opens the landing TUI and sees padding around the xterm.js play surface that reads as the inner bezel of an old CRT. The page edges cut off the outer monitor. Only the inner bezel edges are drawn.
- Draw the bezel in code. No image files. No `<img>`, no background photo, no sprite sheet.
- Adjust colors to fit Ctrl-Die. Existing landing colors: TUI background `#0c0c0c` in `docs/js/tui.js` and `docs/css/site.css`; logo ANSI map is bright white face, cyan near shadow, blue mid shadow, bright black far shadow. Do not invent a second palette here. A later Clanker picks the bezel colors from that Ctrl-Die look.
- Leave room at the bottom for the control strip. The strip itself is the CRT control strip item.
- Degauss is a button on the CRT control strip.
- The play surface stays xterm.js: logo, menu, help, and player manual. The bezel is padding around that surface.
- Keep the 80×32 terminal and the approved logo, menu, help, and `m` manual key. Do not redraw those.

**Files:** `docs/css/site.css` (landing padding and inner bezel). `docs/index.html` (`body.tui`, `.crt-screen`, `#terminal`). `docs/js/tui.js` (fit the 80×32 host inside that padding). Not image files. Not `docs/manual.html`. Not `docs/CNAME`. Not `spec/` in this notes turn.

**Tests:** After `just docs`, http://localhost:8000/ still draws the landing TUI through xterm.js. The page shows inner CRT bezel padding drawn in code, outer monitor edges cut off by the page, and no image file in the network log for the bezel. Harness: `?harness`, then the existing menu, help, and `m` checks still pass.

Rejected. Do not bring these back:

- Image files for the bezel plastic or the glass
- Drawing the full outer monitor, including edges the page would show
- Drawing the control strip as part of this bezel item
- A degauss effect as part of this bezel item
- Replacing the xterm.js play surface with HTML chrome
- Inventing bezel art Meat Bag did not approve

## Player manual

Shipped. Players do not use `docs/manual.html`.

Meat Bag approved `m` as the key that opens the player manual in the landing TUI. `docs/js/tui.js` draws the manual through xterm.js. `m` or `?` on the landing menu opens it on Help. The menu lists `m  manual` alone in the third column under the logo. Help is the first tab. The later pages are the existing `docs/md/` files: `overview.md`, `tui.md`, `games.md`, `saves.md`, `site.md`, `licenses.md`. Same ids as `docs/js/manual.js` `pages`, with Help added in front on the TUI. Arrows and `hjkl` move between those pages. Click a tab. Esc or `q` from the manual returns to the menu. `docs/manual.html` stays in the tree. The landing does not link there.

**Files:** `docs/js/tui.js`. `docs/md/` (existing source). `docs/index.html` has no link to `manual.html`. Not `docs/manual.html` as the player surface. Not `docs/CNAME`.

**Tests:** After `just docs`, open `?harness`. `m` or `?` shows Help as the first tab. Arrows or `hjkl` reach Overview, Terminal, Games, Saves, Site, and Licenses. Esc and `q` return to the menu. http://localhost:8000/manual.html is not a path players use.

Rejected. Do not bring these back:

- Keeping `docs/manual.html` as the player manual
- Drawing the manual in HTML beside xterm.js
- Inventing manual chapters that are not in `docs/md/`

## Logo art

Shipped on the landing TUI.

Meat Bag approved the dice-pair logo in `/cursor/stores/self/docs/logo-dice-pair.md`. `docs/js/tui.js` draws the landing mark. `spec/tui.md` names a cool ANSI/ASCII logo on the landing TUI. Same ANSI colors and block shading as the earlier wordmark. Draw it in xterm.js. Width 70 columns. This item records the art and ANSI colors so a later Clanker can draw them. Meat Bag later asked to tidy the pips: stacked `██` merged into bars. Half-block `▀▀` pips keep each pip separate. Meat Bag then asked to rethink the dice: use block and box-drawing characters, square faces, light shading. The dice use double box-drawing frames `╔ ═ ╗ ║ ╚ ╝`. Meat Bag then asked for four dice and side shading like the wordmark. The mark is four square dice above the wordmark, faces 1, 3, 4, 6, with right-side `▒` shade and the existing bottom shade. Do not invent a second mark or a second palette. The earlier wordmark-only approval is replaced.

**ANSI colors**

xterm.js SGR, 16-color. Reset with `ESC[0m` after each run. Same map as the approved wordmark.

| Part | Glyphs | SGR | Color |
| --- | --- | --- | --- |
| Face and bevel | `█ ▀ ▄ ▌ ╔ ╗ ╚ ╝ ═ ║` | `ESC[1;97m` | bright white |
| Near shadow | `▓` | `ESC[0;36m` | cyan |
| Mid shadow | `▒` | `ESC[0;34m` | blue |
| Far shadow | `░` | `ESC[1;30m` | bright black |
| Reset | | `ESC[0m` | default |

Dice, bars, and wordmark all use this glyph-to-SGR map.

**Approved plain-block art**

```
    ╔══════════╗▒   ╔══════════╗▒   ╔══════════╗▒   ╔══════════╗▒
    ║▓▒░░░░░░▒▓║▒   ║▓▒░░░░░░▒▓║▒   ║▓▒░░░░░░▒▓║▒   ║▓▒░░░░░░▒▓║▒
    ║▒        ▒║▒   ║▒▀▀      ▒║▒   ║▒ ▀▀  ▀▀ ▒║▒   ║▒ ▀▀  ▀▀ ▒║▒
    ║▒   ▀▀   ▒║▒   ║▒   ▀▀   ▒║▒   ║▒        ▒║▒   ║▒ ▀▀  ▀▀ ▒║▒
    ║▒        ▒║▒   ║▒      ▀▀▒║▒   ║▒ ▀▀  ▀▀ ▒║▒   ║▒ ▀▀  ▀▀ ▒║▒
    ║▓▒░░░░░░▒▓║▒   ║▓▒░░░░░░▒▓║▒   ║▓▒░░░░░░▒▓║▒   ║▓▒░░░░░░▒▓║▒
    ╚══════════╝▒   ╚══════════╝▒   ╚══════════╝▒   ╚══════════╝▒
     ░▒▒▒▒▒▒▒▒░      ░▒▒▒▒▒▒▒▒░      ░▒▒▒▒▒▒▒▒░      ░▒▒▒▒▒▒▒▒░

░▒▓████████████████████████████████████████████████████████████████▓▒░

 ▄▄████▄▄  ▄████████▄ ▄██████▄  ▄█▄           ▄██████▄  ▄██▄ ▄███████▄
▓█▀    ▀█▒ ▀▀▀████▀▀▒ ██▀   ▀█▒ ██▒           ██▀   ▀█▒  ██▒ ██▀▀▀▀▀▀▒
█▌      ░▒    ████ ░▒ ██    ██▒ ██▒           ██    ██▒  ██▒ ██▒      
█▌            ████ ░▒ ███████▀▒ ██▒      ▓██▓ ██    ██▒  ██▒ ███████ ▒
█▌      ▄▒    ████ ░▒ ██  ▀█▄ ▒ ██▒      ▒██▒ ██    ██▒  ██▒ ██▀▀▀▀▀ ░
▓█▄    ▄█▒    ████ ░▒ ██   ▀█▒░ ██▄▄▄▄        ██▄  ▄█▀▒  ██▒ ██▄▄▄▄▄▄▒
 ▀▀████▀▀░    ▀██▀ ░  ▀▀    ▀▀░ ▀█████▒       ▀██████▀░ ▄██▄ ▀███████░
  ░▒▓▓▒▒░     ░▒▒░     ░▒▒  ░▒░  ░▒▒▒▒░        ░▒▒▒▒▒░  ░▒▒░  ░▒▒▒▒▒▒░

░▒▓████████████████████████████████████████████████████████████████▓▒░
```

- A Meat Bag opens the landing TUI and sees this four-dice mark, drawn through xterm.js, with the ANSI colors above.
- Four square dice above the wordmark. Faces left to right: 1, 3, 4, 6.
- Each face keeps separate `▀▀` pips so the number stays countable.
- Each die uses a double box-drawing frame, right-side shade, and bottom shade. Do not bring back the diamond outline.
- Do not invent a second mark.

**Files:** `docs/js/` (logo on the TUI shell). `docs/index.html` (TUI host). Not `docs/manual.html`. Not `docs/CNAME`. Not `spec/` in this notes turn.

**Tests:** No test recipe. After `just docs`, the landing TUI shows this four-dice mark in xterm.js: four square dice above the wordmark, faces 1, 3, 4, 6 with separate pips, box-drawing frames, side and bottom shades, bright white face, cyan near shadow, blue mid shadow, bright black far shadow.

Rejected. Do not bring these back:

- The earlier wordmark-only logo
- The earlier figlet-style draft
- The jagged `▄▀` / `▀▄` diamond right die
- Waiting on a logo draft that Meat Bag already approved

## Help-screen copy

Shipped on the landing TUI.

Help is the first tab of the player manual. `docs/js/tui.js` draws it. `?` opens the manual on that tab. Esc or `q` leaves the manual. Keep the start, leave, and switch-game words. Bezel Help and Settings lines shipped with those keys.

**Menu and help**

Menu:

```
   2  2048                    n  NetHack                m  manual
   b  Brogue                  t  Tetris

   h j k l  ← ↓ ↑ →     move
   Enter                start
   ?                    help
   Esc                  leave
```

Help:

```
  Ctrl-Die

  Start a game
    On the menu, pick 2048, Brogue,
    NetHack, or Tetris with 2, b, n, t,
    or the arrows. Enter starts.

  Leave a game
    Quit or save inside the game.
    You return to this menu.

  Switch games
    Leave the current game, then pick
    the other one from the menu.

  Bezel
    Help opens this manual over the current screen.
    Settings picks a VFX theme or clears saved games.

  ?          this help
  Esc        leave this screen
```

- A Meat Bag presses `?` and sees Help as the first manual tab.
- Esc or `q` leaves the manual. The drawn hint says `Esc`.
- Draw this copy through xterm.js. Do not put it on `docs/manual.html`.

**Files:** `docs/js/` (help and menu text on the TUI shell). `docs/index.html` (TUI host). Not `docs/manual.html`. Not `docs/CNAME`.

**Tests:** After `just docs`, `?` on the landing TUI shows Help as the first manual tab, including `n`, `b`, Enter, and Esc. Esc or `q` leaves the manual.

Rejected. Do not bring these back:

- A separate help screen beside the manual
- Drawing help as HTML on `docs/manual.html`

## Licenses and corresponding source

Shipped.

Ctrl-Die stays SPL-1.0. 2048 is Ctrl-Die code and stays SPL-1.0. NetHack stays NGPL. Brogue CE stays AGPL-3.0. Tetris stays BSD-3-Clause. Do not relicense the vendored games. Do not stamp SPL-1.0 on vendored game files. Meat Bag: if we keep Brogue source, also keep NetHack source for completeness.

GitHub Pages publishes `/docs` only. Source that lives only at the repo root is on GitHub and is not served by Pages. Corresponding source therefore lives under `/docs`.

**Required layout when the games ship**

```
docs/LICENSE.txt             SPL-1.0 (copy of repo LICENSE; .txt so Pages shows it)
docs/NOTICE.txt              license and source index (already present)
docs/vendor/nethack/
  LICENSE                    NGPL, unmodified (`dat/license`)
  src/                       corresponding source used to build this WASM
  (WASM, JS loader, game data)
docs/vendor/brogue/
  LICENSE.txt                AGPL-3.0, unmodified
  src/                       corresponding source used to build this WASM
  (WASM, JS loader, game data)
```

A tarball under that game's vendor directory is fine if Pages can serve it and `docs/NOTICE.txt` names the file. The source drop is the complete corresponding source for the WASM we ship, including any Ctrl-Die patches to that game and the scripts that build it.

**This turn**

- Spec, HANDOFF, README, AGENTS.md, and the manual state the obligation.
- `docs/NOTICE.txt` and `docs/LICENSE.txt` are Pages-servable. `docs/md/licenses.md` is the manual page.
- NetHack 5.0.1 source, with COMPRESS commented out in `include/config.h`, is in `docs/vendor/nethack/src/`. NGPL is `docs/vendor/nethack/LICENSE`.
- Brogue CE 1.16 source, with the MainMenu.c return-to-landing patch and the Buttons.c hotkey yellow patch, is in `docs/vendor/brogue/src/`. AGPL-3.0 is `docs/vendor/brogue/LICENSE.txt`.
- Build scripts and `clear_stdin.c` are in each game's `build/` directory.
- `docs/NOTICE.txt` Status is shipped. `docs/md/licenses.md` points at the license files.

**Files:** `spec/games.md`, `spec/site.md`, `docs/NOTICE.txt`, `docs/LICENSE.txt`, `docs/md/licenses.md`. Later: `docs/vendor/nethack/`, `docs/vendor/brogue/`. Not `docs/CNAME`.

**Tests:** No test recipe. After `just docs`, http://localhost:8000/NOTICE.txt and http://localhost:8000/LICENSE.txt load from this origin as text. The landing manual Licenses page names those files. After the games ship, those NOTICE paths also load, and each game directory has its own license file with no SPL stamp.

Rejected. Do not bring these back:

- Relicensing NetHack, Brogue, or Tetris as SPL-1.0
- Stamping SPL-1.0 on game files
- Shipping Brogue source and omitting NetHack source
- Publishing corresponding source only outside `/docs`, where Pages cannot serve it
- A written offer instead of source Pages can serve

## TTY WASM path

Shipped.

Meat Bag decided: rebuild vanilla NetHack 5.0 with `win/tty`, Brogue CE with `TERMINAL=YES`, and Tetris as silent ncurses to WASM, then bridge to vendored xterm.js. 2048 is a silent TTY rewrite for Ctrl-Die, also rebuilt to WASM. Write our own PTY bridge to xterm.js. Study JNetHack-Web and Rogoweb; do not copy their code. Do not vendor xterm-pty unless Meat Bag later asks. Do not vendor nethackweb React or BrogueJS canvas as the player display. Official `CROSS_TO_WASM` is not this path. Saves still IndexedDB via IDBFS. Ignore versions with audio. Use silent TTY builds of 2048, NetHack, Brogue, and Tetris. No audio work.

`spec/games.md` allows these TTY WASM builds. `spec/tui.md` requires everything the player sees through xterm.js, including 2048, NetHack, Brogue, and Tetris. `spec/saves.md` requires IndexedDB through IDBFS.

**Study, do not copy**

- JNetHack-Web: https://github.com/zegalur/jnethack-web — unofficial browser JNetHack. README: Emscripten, xterm.js, and xterm-pty. Play: https://zegalur.github.io/jnethack-web/. Study the TTY-to-xterm.js shape. Do not copy its code. Ctrl-Die is vanilla NetHack 5.0, not JNetHack.
- Rogoweb: https://github.com/ChristineTham/rogoweb — Rogue and Rog-O-Matic to WASM, VT100-style terminal with xterm.js. Study the WASM-to-xterm.js shape. Do not copy its code. Ctrl-Die is not Rogue.

**Rebuild and bridge**

- NetHack 5.0.1 is rebuilt with `win/tty` to WASM. Silent. No audio. COMPRESS is commented out in the vendored `include/config.h` because WASM cannot fork compress.
- Brogue CE 1.16 is rebuilt with `TERMINAL=YES` (curses) to WASM. Silent. No audio. After a game ends, `MainMenu.c` sets `NG_QUIT` so the WASM returns to the landing menu. Button hotkey letters use yellow `{100,100,0}`, the same yellow as the dungeon bar.
- Tetris is brenns10/tetris rebuilt as silent ncurses WASM. No SDL. `t` starts it. See Tetris WASM.
- 2048 is a Ctrl-Die silent TTY rewrite rebuilt to WASM. No ncurses. `2` starts it. See 2048 WASM.
- WASM, loaders, game data, licenses, and corresponding source live under `docs/vendor/2048/`, `docs/vendor/nethack/`, `docs/vendor/brogue/`, and `docs/vendor/tetris/`. Loaded from this origin. No CDN.
- `docs/js/pty.js` is our PTY bridge. Game TTY bytes go to vendored xterm.js. Keys come back the same way. Not xterm-pty. Not JNetHack-Web or Rogoweb code. After a game ends, the landing menu redraws before IDBFS sync; the next start waits for that sync.
- Bridge traps a later Clanker needs: set `Module.ENV` in `preRun` before the first `getenv`; call `Module._main` and wait `Asyncify.whenDone()` because `callMain` treats an unwind as exit; `ASYNCIFY_IMPORTS` must name `wasi_snapshot_preview1.fd_read`; `ASYNCIFY_ADD=read`; musl `readv` zero-length iovec must return 0 at once; after a successful TTY read call `ctrl_die_clear_stdin`; TTY `poll` must report readable only when a key is queued, or ncurses nodelay blocks; leave xterm CR as CR (Brogue `keyname` turns a bare LF into `j`); NetHack needs an empty `/nh/perm`; Brogue needs `keymap.txt` in the play dir; batch TTY `put_char` bytes and flush once per turn, because one xterm write per byte lets Brogue's truecolor flame redraw starve keys and leave `q` on a blank screen with a stray cursor; forward xterm.js `onBinary` as well as `onData`, because VT200 mouse reports are binary and Brogue clicks never arrive on `onData` alone; rewrite VT200 mouse prefix `\E[M` to `\E[<` before the PTY queue, because the WASM xterm fallback has `kmous=\E[<` and no `XM`, so ncurses enables mode 1000 but `KEY_MOUSE` waits for `\E[<`, and raw `\E[M` matches `dl1` so the payload bytes leak as keys; hold the next mouse report until stdin is empty, because a browser click queues press and release together and ncurses then returns only the release, so Brogue buttons never see the press.
- No game audio work. Do not add sound, music, or a mute control to NetHack, Brogue, or Tetris. The bezel degauss key is separate: it plays a short Web Audio thunk.
- Saves: IndexedDB via IDBFS. See IndexedDB saves.

**Files:** `docs/vendor/2048/`, `docs/vendor/nethack/`, `docs/vendor/brogue/`, and `docs/vendor/tetris/` (TTY WASM builds, game data, license texts, corresponding source). `docs/vendor/` (xterm.js). `docs/js/` (our PTY bridge and TUI shell). `docs/NOTICE.txt` (update the paths once the games ship). Not nethackweb React. Not BrogueJS canvas. Not xterm-pty unless Meat Bag later asks. Not `docs/CNAME`.

**Tests:** No test recipe. After `just docs`, choosing 2048, NetHack, Brogue, or Tetris runs that TTY WASM build and draws the game in xterm.js. Network log: game files and xterm.js load from this origin. No nethackweb React UI. No BrogueJS canvas.

Rejected. Do not bring these back:

- nethackweb React as the player display
- BrogueJS canvas as the player display
- Official NetHack `CROSS_TO_WASM` / shim window port as this path
- Copying JNetHack-Web or Rogoweb code
- Vendoring xterm-pty unless Meat Bag later asks
- A CDN for game binaries or xterm.js
- Versions with audio
- Audio work

## NetHack WASM

Shipped.

`guillaumebrunerie/nethackweb` is no longer the display path. Do not vendor its React UI or treat `build/nethack.js` / `build/nethack.wasm` as the Ctrl-Die player build. The NetHack display path is the TTY WASM path item: vanilla NetHack 5.0 with `win/tty`, rebuilt to WASM, bridged to xterm.js with our own PTY bridge. Use a silent TTY build. Ignore versions with audio. No audio work. Official `CROSS_TO_WASM` is not this path. Saves still IndexedDB via IDBFS. NGPL stays with the NetHack files.

**Files:** same as TTY WASM path. Not `guillaumebrunerie/nethackweb` as the player display. Not `docs/CNAME`.

**Tests:** No test recipe. After `just docs`, NetHack draws in xterm.js from the TTY WASM build, not from nethackweb React.

Rejected. Do not bring these back:

- nethackweb React as the player display
- Official `CROSS_TO_WASM` as this path
- Loading NetHack from a CDN
- Versions with audio
- Audio work

## Brogue WASM

Shipped.

`brturn/BrogueCE` branch `brogue-js` (BrogueJS) is no longer the display path. Do not vendor its canvas UI or treat that port's `brogue.js` / `brogue.wasm` as the Ctrl-Die player build. The Brogue display path is the TTY WASM path item: Brogue CE with `TERMINAL=YES`, rebuilt to WASM, bridged to xterm.js with our own PTY bridge. Use a silent TTY build. Ignore versions with audio. No audio work. Saves still IndexedDB via IDBFS. AGPL-3.0 stays with the Brogue files.

**Files:** same as TTY WASM path. Not BrogueJS canvas as the player display. Not `docs/CNAME`.

**Tests:** No test recipe. After `just docs`, Brogue draws in xterm.js from the TTY WASM build, not from BrogueJS canvas.

Rejected. Do not bring these back:

- BrogueJS canvas as the player display
- Loading Brogue from a CDN
- Older BrogueJS 1.7.4 as the display path
- Versions with audio
- Audio work

## Tetris WASM

Shipped.

brenns10/tetris rebuilt as silent ncurses WASM. No SDL, no SDL_mixer, no theme music. BSD-3-Clause stays with the Tetris files. Corresponding source is `docs/vendor/tetris/src/`. Build notes: `docs/vendor/tetris/build/BUILD.txt`. `t` starts it from the landing menu. The board is 22×10 cells at 2 columns each, plus next, hold, and score. The game grid is 40×24 so that UI fits in the glass.

`docs/js/pty.js` mounts IDBFS at `/tetris-idb`, copies that tree into `/tetris`, and treats Tetris like Brogue: nodelay, so Home kills the PTY. Pause, save, and boss mode wait with nodelay plus `sleep_milli` so Home can stop the game. A blocking `getch` does not. `s` writes `tetris.save` and returns from `main`. Starting Tetris again auto-loads that file and leaves it in place, so Home or quit without a new save still keeps progress. ncurses turns on application cursor keys, so a Meat Bag arrow arrives as SS3 (`ESC O B` for Down). The harness sends those same bytes while that mode is on.

**Files:** `docs/vendor/tetris/` (WASM, BSD-3-Clause text, corresponding source, build script). `docs/js/pty.js`, `docs/js/tui.js`. Not SDL. Not `docs/CNAME`.

**Tests:** After `just docs`, `t` draws Tetris in xterm.js at 40×24. Arrow keys move, rotate, and drop. `s` then `t` restores the board. Home from play, pause, or the save prompt returns to the menu. `q` returns to the menu.

Rejected. Do not bring these back:

- SDL or SDL_mixer audio
- Stamping SPL-1.0 on Tetris files
- Unlinking `tetris.save` on load
- Blocking `getch` in the WASM pause, save, or boss wait

## 2048 WASM

Shipped.

Ctrl-Die original 2048, silent TTY WASM. Studied plibither8/2048.cpp (MIT) for the terminal shape: 4×4 board, hjkl and arrows, save and resume. Did not copy that code. Did not vendor that tree. 2048 here is Ctrl-Die code and stays SPL-1.0. Corresponding source is `docs/vendor/2048/src/`. Build notes: `docs/vendor/2048/build/BUILD.txt`. `2` starts it from the landing menu. The game grid is 40×24 so the board and hints fit in the glass. No ncurses. No audio.

`docs/js/pty.js` mounts IDBFS at `/2048-idb` and copies that tree into `/2048` before `main`. Blocking `getchar` is fine: Home halt returns TTY EOF, same as NetHack. `s` writes `2048.save` and returns from `main`. Starting 2048 again auto-loads that file and leaves it in place. `q` leaves without a new save. `r` starts a new board. `h j k l` and arrows move. `a` and `d` also move left and right. `s` is save, so `w` is not a move key.

**Files:** `docs/vendor/2048/` (WASM, SPL-1.0 note, corresponding source, build script). `docs/js/pty.js`, `docs/js/tui.js`. Not plibither8/2048.cpp. Not `docs/CNAME`.

**Tests:** After `just docs`, `2` draws 2048 in xterm.js at 40×24. Arrows and `hjkl` move tiles. `s` then `2` restores the board. Home from play returns to the menu. `q` returns to the menu.

Rejected. Do not bring these back:

- Copying plibither8/2048.cpp
- Vendoring that MIT tree as if it were this game
- Audio
- A second HTML 2048 board beside xterm.js

## Candidate games for expansion

Candidates only. 2048 and Tetris already shipped. Landing menu and spec name 2048, Brogue, NetHack, and Tetris. Any later addition follows the same pattern: separate WASM module, shared PTY bridge, corresponding source under `/docs`, original license kept with the vendored files. Do not relicense a vendored game under SPL-1.0. Same approach as current games: Emscripten silent TTY WASM, PTY bridge to vendored xterm.js, load from landing TUI.

### doctorfree/ninvaders

- Repo: https://github.com/doctorfree/ninvaders
- Language: C + ncurses
- License: GPL (original nInvaders)
- Why it fits: Classic Space Invaders clone in pure ncurses. Maintained fork with CMake and packaging. Multi-file but still modest.
- Caveats for Ctrl-Die: GPL — keep the original license with the vendored source exactly as we already do for Brogue (AGPL) and NetHack (NGPL). Requires the usual Emscripten + ncurses adjustments.
- Integration notes: Good arcade variety once the first two are working. Controls are arrows + space to fire + Esc to quit.

## IndexedDB saves

Shipped.

`spec/saves.md`: saves persist in IndexedDB in the browser. A reload keeps the player's progress for each game. `docs/md/saves.md`: saves stay in this browser, in IndexedDB; close the tab and come back later and the games can pick up from those saves. Meat Bag decided saves still use IndexedDB via IDBFS on the TTY WASM path. nethackweb and BrogueJS are no longer the display path; do not keep their save mounts as the product path.

`docs/js/pty.js` mounts IDBFS at `/2048-idb`, `/nethack-idb`, `/brogue-idb`, and `/tetris-idb`, copies those trees into `/2048`, `/nh`, `/brogue`, and `/tetris` before `main`, and syncs back when the game ends. 2048 resumes `2048.save` when you start it again after `s`. NetHack restore lists the saved character. Brogue Play → Load Game lists the `.broguesave` file. Tetris resumes `tetris.save` when you start it again after `s`. Settings on the bezel can clear those IndexedDB stores after asking. `ctrlDiePty.clearSaves()` stops a running game first so a later sync cannot write the old save back.

**Reload keeps progress for each game**

- A Meat Bag plays, closes the tab or reloads, opens Ctrl-Die again, and that game can pick up from the save in this browser.
- Persistence is IndexedDB. Not `localStorage`. Not a server.
- Each game keeps its own progress (`spec/saves.md`: "for each game").
- Persist each TTY WASM game through IDBFS into IndexedDB. Spec wants IndexedDB; IDBFS is the decided IndexedDB path.
- Do not invent a second save format.
- Saves cannot be finished before the TTY WASM games exist. Order is above.

**Files:** TTY WASM builds under `docs/vendor/2048/`, `docs/vendor/nethack/`, `docs/vendor/brogue/`, and `docs/vendor/tetris/` (IDBFS mount for each game). `docs/js/` (our PTY bridge loads those builds). Not nethackweb or BrogueJS save glue as the product path. Not `docs/CNAME`.

**Tests:** No test recipe. After `just docs`, start a game, make progress, reload http://localhost:8000/, return to that game: progress is still there. Repeat for the other game. DevTools Application → IndexedDB shows the save data. A different browser profile does not see it.

Rejected. Do not bring these back:

- `localStorage` or cookies as the save store
- A backend or cloud save
- One shared save blob that mixes the games
- Inventing a second IndexedDB store beside IDBFS
- Keeping nethackweb or BrogueJS save mounts as the product path

## Switch and return

Shipped.

`spec/tui.md`: from a game, the player can exit back to the menu. The player can switch between the games and return to the landing TUI at any time. `docs/md/tui.md`: leave a game to return to the menu; switch games or go back to the landing screen whenever you want. Meat Bag decided Esc or `q` leaves a screen.

**Leave a game, switch, return**

- From NetHack, quit or save inside the game. The player returns to the menu. That is the approved help copy.
- From Brogue, quit or save inside the game. The player returns to the menu.
- From Tetris, `q` or `s` leaves. Home also returns to the menu. The player returns to the menu.
- From 2048, `q` or `s` leaves. Home also returns to the menu. The player returns to the menu.
- From the menu, `2`, `n`, `b`, `t`, `h j k l`, arrows, and Enter pick and start a game. Enter on the manual opens that screen.
- Esc or `q` leaves a TUI screen such as the manual or the menu.
- `m` opens the player manual from the landing menu. Meat Bag approved that key.
- `?` opens the manual on Help. While a TTY WASM game is running, that game still owns its own keys. Do not guess a second leave-game key on the keyboard. Home on the CRT control strip is the decided way back to the menu. Help on the bezel opens the manual modal over the game.
- Reuse the landing TUI menu from the landing item. Do not add a second HTML game picker.
- Saves must still be there after a switch or a return (`spec/saves.md`). Do not wipe IndexedDB on exit unless the named port already does that as its own quit.

**Files:** `docs/js/` (session switch on the TUI/game shell). `docs/index.html` (still the one play page). Not a second site. Not `docs/manual.html`. Not `docs/CNAME`.

**Tests:** No test recipe. After `just docs`, play 2048, quit or save inside the game, confirm the menu is back, start NetHack, quit or save, start Brogue with `b` or the arrows and Enter, quit or save, start Tetris with `t`, `q` or `s`, confirm the landing TUI can be reached. Reload and confirm each game's save still loads.

Rejected. Do not bring these back:

- Separate HTML pages per game as the way to switch
- A browser back-button-only exit with no in-TUI return
- A leave-game key on the keyboard other than quit or save inside the game. Home on the bezel is decided.
- Ignoring the approved help copy keys on the menu

## CRT control strip

Shipped.

The landing already has the inner CRT bezel. `docs/index.html` wraps `#terminal` in `.crt-screen` and puts `.crt-strip` under it. `docs/css/site.css` paints `body.tui` as the inner CRT plastic and lays the strip in the bottom bezel. `docs/js/tui.js` draws the landing menu, manual, Help and Settings modals, and games through xterm.js. `n` / `b` / `t` / Enter start a game with `window.ctrlDiePty.startGame`. While `screen === "game"` and no modal is open, `handle` returns and that game owns the keys. Home calls `window.ctrlDiePty.stopGame`, which stops the WASM session and lets `startGame` resolve so the landing menu draws again. No page reload. NetHack leaves on TTY EOF. Brogue and Tetris nodelay treat EOF as no key, so Home kills that PTY and the next TTY read throws. Do not throw from `poll()`: that sleep is `Asyncify.handleAsync`, and a throw there never wakes WASM. Help copy still says quit or save inside the game. Do not invent in-game quit keys here.

**Bottom control buttons**

- A Meat Bag sees five controls on the bottom of the CRT bezel, left to right: home, Help, Settings, VFX, and degauss.
- The keys are round plastic nubs in inset wells, same plastic as the CRT. Rest stays icon-only. On a desktop (`min-width: 721px`), hover or focus shows Home, Help, Settings, VFX, or Degauss. Phones skip that hover text. No browser-default button chrome. Accessible names stay `home`, `help`, `settings`, `VFX`, and `degauss`.
- Keep the whole key, including its well, inside the bezel with clear space from the glass edge line and from the page edge. Do not let a well sit on that line.
- Icons are vendored Tabler Icons 3.63.0 outline SVGs in `docs/vendor/tabler/`: `home.svg`, `help.svg`, `settings.svg`, `device-tv-old.svg` (VFX), `magnet.svg` (degauss). CSS masks paint them. Each icon keeps its own MIT LICENSE copy. No CDN. No `package.json`.
- Help opens the manual as a box-drawing modal on a second xterm.js surface, including during a game. A second Help click closes it. Esc or `q` also closes it and returns to whatever was underneath. The modal glass is 256-color 234 (`#1c1c1c`) with 252 text (`#d0d0d0`). Landing logo and game colors stay unchanged.
- Settings opens a matching modal. It lists VFX themes Teal, Amber, and Green, and Clear saved games. A second Settings click closes it. Opening the other modal switches. Clearing asks first, then `ctrlDiePty.clearSaves()` wipes the IDBFS IndexedDB stores.
- degauss shears the image inside the glass sideways like an old CRT, then settles. The bezel frame stays still. It also plays a short Web Audio sound: a thunk, a 50 Hz coil hum with harmonics, a resonant cabinet filter, a shadow-mask ring, and a short noise rush. If VFX is off, degauss turns VFX on and leaves it on, and the VFX key switches to the ON face.
- VFX starts off. OFF is a dimmer icon. ON is the latched pressed face. VFX toggles old-school CRT glass: light scanlines, vignette, grain, and a light roll, drawn with vendored PixiJS 8.24.0 in `docs/vendor/pixi/` (`pixi.min.js` and MIT `LICENSE`). Teal is the original glass. Amber and Green change CRT color and a little distortion. Meat Bag asked to tone the glass down so text stays easy to read. The `sourceMappingURL` comment is stripped. No CDN. No `package.json`.
- home opens the landing menu. From a game it stops that game first. Reuse the landing menu `docs/js/tui.js` already draws. Do not add a second HTML game picker.
- While a game runs and no modal is open, that game still owns xterm.js keys. The home button is the obvious way back. Do not guess a second leave-game key on the keyboard.
- `spec/tui.md` and `docs/md/` name the strip.
- Keep the inner CRT bezel, the 80×32 landing, phone scale, and the existing menu keys.
- A click on a strip button still bubbles to the body so the terminal refocuses. While a modal is open, that click focuses the modal terminal.

**Files:** `docs/index.html` (buttons on the bezel, `#modal`). `docs/css/site.css` (bottom strip and modal). `docs/js/crt.js` (VFX, themes, and degauss). `docs/js/tui.js` (home, Help modal, Settings modal). `docs/js/pty.js` (`stopGame`, `clearSaves`). `docs/vendor/pixi/`. `docs/vendor/tabler/`. `docs/js/harness.js` (`press()` for Clankers). Not `docs/manual.html`. Not `docs/CNAME`.

**Tests:** After `just docs`, http://localhost:8000/ still draws the landing TUI through xterm.js inside the CRT bezel. The bottom of the bezel shows home, Help, Settings, VFX, and degauss as plastic keys with Tabler icons. VFX starts off and shows the OFF face. Desktop hover shows Home, Help, Settings, VFX, and Degauss. Help opens the box-drawing manual over the landing and over a game. Settings switches Teal, Amber, and Green. Clear asks before it wipes saves. Start NetHack, Brogue, or Tetris, press home, confirm the landing menu is back. Toggle VFX on and off and confirm the key face follows. Press degauss with VFX off and confirm VFX turns on, the VFX key shows the ON face, the image inside the glass shears, the bezel stays still, and the degauss sound starts. Network log: PixiJS and the Tabler SVGs load from this origin, and no request to a CDN. Harness: `?harness`, then the existing menu and `m` checks still pass. `ctrlDieHarness.press("home")` from a game returns to the menu. `press("help")` and `press("settings")` open those modals. A second press of the same key closes that modal.

Rejected. Do not bring these back:

- Permanent text labels on the keys at rest
- Rectangular text buttons that look like web chrome
- Letting a key well overlap the glass edge line
- A heavy CRT overlay that crushes the TUI text
- Leaving the player in a game with no obvious way back to the menu
- Loading PixiJS or Tabler Icons from a CDN
- Adding npm, a bundler, or `package.json` to fetch PixiJS or Tabler Icons
- Image files for the bezel plastic
- A second HTML game picker
- Dropping Help or Settings from the bezel

## Narrow bezel and rack background

Shipped.

`docs/index.html` is `body.tui` with `.crt-rack` behind `.crt-monitor`. The monitor holds `.crt-screen` around `#terminal`, `#modal`, and `.crt-vfx`, then `.crt-strip`. `docs/css/site.css` pins `body.tui` to the visual viewport and paints the room `#0a0c0d`. `.crt-monitor` is the outer case: plastic gradient from `#1c1e20` through `--crt-plastic` `#171717` to `--crt-plastic-dark` `#111`, visible left and right edges. Desktop width comes from `--crt-monitor-w`. `fitMonitor()` in `docs/js/tui.js` measures the current cell width at `BASE_FONT` 15 and sizes the case to 100 columns on every page. Landing stays 80×32. NetHack is 80×24. Brogue is 100×34. The case does not grow when Brogue starts. Terminal text stays at the left of the glass with the normal padding. If the grid still does not fit, `fitTerminal()` scales it. `max-width: 720px` still fills the visual viewport. `.crt-screen` is `flex: 1` glass on `--crt-screen` `#0c0c0c`. `fitTerminal()` still scales a grid that does not fit. `docs/js/crt.js` draws the rack on `.crt-rack` with a second `PIXI.Application`: cabinet kinds that differ at a glance in height, width, bay count, blank panels, and open frames; far/mid/near rows; cable trays; floor; computer towers; small CRT silhouettes; faint cloud washes between those layers; haze; many small faint yellow and teal status blinks with mixed timing; and two rare red lamps. Cloud hues come from the logo ANSI colors and the Teal, Amber, and Green VFX themes, kept light enough to stay a background. `startPixi()` still owns VFX on `.crt-vfx`. VFX starts off. The rack stays visible. `window.ctrlDieRack.ready()` is the Clanker hook. Colors stay on the Ctrl-Die look. No image files. No CDN.

This item replaces the earlier CRT bezel decision that the page edges cut off the outer monitor. Side edges of the monitor now show. The inner glass, the five strip keys, VFX, degauss, Help, Settings, and Home stay.

**Narrower monitor, side edges, rack background**

- A Meat Bag opens the landing and sees a CRT that hugs the terminal. Left and right monitor edges are visible. The leftover width is a high-tech server-rack and computer background.
- Desktop width stays one size on every page, wide enough for Brogue 100×34 at font 15. `fitMonitor()` sets `--crt-monitor-w` from the current cell width times 100 columns. Landing, manual, Help, Settings, NetHack, and Tetris use that same case. Text stays left-aligned in the glass. `fitTerminal()` still scales a grid that does not fit. Font stays 15. Every column and row of NetHack, Brogue, and Tetris stays visible.
- Left and right outer monitor edges are drawn in code. No image files. Inner glass, lip, overscan, and bottom control strip stay.
- The leftover width is a PixiJS rack room on `.crt-rack`: cabinet kinds that differ at a glance in height, width, bay count, blank panels, and open frames; far/mid/near rows; cable trays; floor; computer towers; small CRT silhouettes; faint cloud washes between the layers; haze; many small faint yellow and teal status blinks with mixed timing; and two rare red lamps. Cloud hues come from the logo and the VFX themes, kept light enough to stay a background.
- The rack canvas is not `.crt-vfx`. VFX starts off. The rack stays visible.
- The play surface stays xterm.js. The bezel and the rack are chrome around that surface.
- Colors stay on the Ctrl-Die look: screen `#0c0c0c`, plastic `#111` / `#171717`, accent `#008080`.
- Phone `max-width: 720px` still fills the visual viewport. `pinViewport()` / `layout()` stay.
- `spec/tui.md` and `docs/md/tui.md` name the narrower monitor, the visible side edges, and the rack background.

**Files:** `docs/css/site.css`, `docs/index.html`, `docs/js/crt.js`, `docs/js/tui.js`, `docs/vendor/pixi/`, `spec/tui.md`, `docs/md/tui.md`. Not `docs/manual.html`. Not `docs/CNAME`. Not `docs/vendor/xterm/`. Not `docs/vendor/tabler/`. Not game WASM.

**Tests:** No Justfile test recipe. After `just docs`, http://localhost:8000/ still draws the landing TUI through xterm.js. On a wide desktop the CRT is narrower than the page, the left and right monitor edges show, and the leftover width is a PixiJS server-rack and computer background with mixed cabinets, faint clouds, and blinking lights. Landing, manual, Help, Settings, NetHack, Brogue, and Tetris keep the same monitor width. The 80×32 logo and menu still fit in the glass. Brogue 100×34 title and play stay fully visible. NetHack 80×24 stays fully visible. Tetris 40×24 stays fully visible. Strip keys, VFX, degauss, Help, Settings, and Home still work. Network log: PixiJS loads from this origin under `docs/vendor/pixi/`, and no request to a CDN. No image file for the bezel or the rack. Harness: `?harness`, then the existing menu, `m`, and `ctrlDieHarness.press()` checks still pass.

Rejected. Do not bring these back:

- Leaving the bezel stretched to the page edges with empty side plastic
- Keeping the outer monitor cut off after this item ships
- Image files, photos, or sprite sheets for the monitor, the rack, or the computers
- Loading PixiJS from a CDN, or adding npm, a bundler, or `package.json`
- Drawing the rack as xterm.js characters, or replacing the play surface with HTML chrome
- Painting the rack on `.crt-vfx`, or hiding the rack while VFX is off
- Tying the rack background to a VFX theme
- Changing the five strip keys, the approved logo, or the 80×32 landing
- Inventing a second color palette for this chrome

