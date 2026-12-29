# HANDOFF

Session notes, not product yet. Do not implement until asked. A later Clanker has no chat. `spec/` is the source of truth. Player-facing manual: landing TUI through xterm.js. Manual source files today: `docs/md/`. Landing: `docs/index.html`. `docs/manual.html` is not the player manual.

## Goal

Ctrl-Die is a fully terminal-style website. The landing page is a rich TUI drawn through xterm.js, with an ANSI/ASCII logo, a NetHack / Brogue menu, and a help screen. Both games run from existing Emscripten/WebAssembly ports, fully client-side. Saves persist in IndexedDB. The player can switch games and return to the landing TUI at any time.

## Current state

Skeleton only. Docs site, spec, agents notes, Justfile, SPL-1.0. No TUI, no vendored xterm.js, no WASM builds.

`docs/index.html` is still HTML copy (`body.landing`, heading Ctrl-Die, link to `manual.html`). `docs/manual.html` loads `docs/vendor/marked/marked.min.js` and `docs/js/manual.js`. `docs/js/manual.js` `pages` lists `overview`, `tui`, `games`, `saves`, `site`. `docs/css/site.css` styles that HTML shell. `docs/vendor/` holds only `marked/`. `Justfile` recipes: `default`, `docs`, `run`. Both serve recipes run `python -m http.server 8000 --directory docs`. No test files. No `package.json`. `docs/CNAME` is `ctrl-die.stupid.systems`. `README.md` still points the Manual link at `https://ctrl-die.stupid.systems/manual.html`.

## Shipped

- Docs skeleton, spec, Justfile, SPL-1.0, and vendored marked: shipped.
- Vanilla HTML/CSS/JS on the current site (`docs/index.html`, `docs/manual.html`, `docs/js/manual.js`, `docs/css/site.css`, no bundler, no `package.json`): shipped. Keep that constraint on every later item.
- GitHub Pages already serves `/docs` (`spec/site.md`). Custom domain `ctrl-die.stupid.systems` is in `docs/CNAME`. Public DNS already has a CNAME to `iamtew.github.io`. The site serves at https://ctrl-die.stupid.systems. Enforce HTTPS is still off in Pages settings. Leave `docs/CNAME` alone.

## Traps

- `spec/` is the source of truth. Do not invent features, IndexedDB names, logo art, help copy, or xterm.js glue that Meat Bag did not decide.
- Meat Bag chose the WASM ports. Brogue: `brturn/BrogueCE` branch `brogue-js`. NetHack: `guillaumebrunerie/nethackweb`. Both draw on their own UI, not xterm.js. Wiring them into xterm.js is extra work. Do not invent that glue in this file.
- Both chosen ports already persist with IDBFS, which is IndexedDB. Spec still wants saves in IndexedDB. Reuse each port's IDBFS. Do not invent a second save store.
- Brogue CE is AGPL-3.0. The nethackweb WASM binary is NGPL. Ctrl-Die SPL-1.0 does not relicense either game. Keep each game's license with the vendored files.
- Fully client-side. Vanilla HTML, CSS, and JS only. No TypeScript, no bundler, no framework, no `package.json`. Vendor every third-party file. No CDNs.
- Everything the player sees is drawn through xterm.js (`spec/tui.md`, `AGENTS.md`), including the player-facing manual.
- GitHub Pages publishes `/docs`. `docs/.nojekyll` is already there. Leave `docs/CNAME` alone.
- Serve with `just docs` or `just run` (same files). Open http://localhost:8000/. Do not start a second server on that port. `file://` cannot fetch the manual markdown (`docs/js/manual.js`).
- There is no test recipe and no test file. Do not invent one in a later item unless Meat Bag asks. Prove a change by serving `docs/` and using the page.
- Product copy that ships belongs in `spec/` and `docs/md/`. This file is session notes.
- License is SPL-1.0. Keep each vendored tree's own LICENSE beside it, as `docs/vendor/marked/LICENSE.md` already does.
- Help-screen copy is approved. Use the words in the Help-screen copy item. Do not rewrite them.
- Logo art is approved. Use the wordmark in the Logo art item. No die. Do not redraw it.

Order: vendor xterm.js, then landing TUI (logo and help copy are approved), then player manual in that TUI, then vendor the chosen WASM ports, then keep those ports' IDBFS saves, then switch and return. Keys from the approved help copy: `n` NetHack, `b` Brogue, letters or arrows move, Enter starts, `?` help, Esc or `q` leave a screen. `docs/manual.html` is not the player manual. xterm.js glue for the game UIs is extra work and is not specified here.

## Vendor xterm.js

Decided. Not built.

`docs/vendor/` holds only `docs/vendor/marked/marked.min.js` and `docs/vendor/marked/LICENSE.md`. `spec/site.md` and `AGENTS.md` require xterm.js vendored in the repo. Nothing under `docs/` loads xterm.js today. This item puts a copy of xterm.js in the repo so the landing TUI can load it from a local path.

**Vendor the xterm.js files the site will load**

- A later Clanker copies the xterm.js distribution files the TUI needs into `docs/vendor/`, with that project's LICENSE beside them, the same way marked already sits in `docs/vendor/marked/`.
- `docs/index.html` (or the TUI shell it becomes) loads those files with a relative path. No CDN URL.
- Which xterm.js release, and whether addons are needed, is not in the spec. Do not guess a version or an addon list here. Ask if the copy cannot be chosen from the files the TUI actually loads.

**Files:** `docs/vendor/` (add the xterm.js copy and its LICENSE). `docs/index.html` only when a page must load the vendored script. Not `docs/vendor/marked/` (leave marked as it is). Not `docs/CNAME`. Not `spec/`.

**Tests:** No test recipe. After `just docs`, the served page's network log shows xterm.js loaded from this origin under `docs/vendor/`, and no request to a CDN.

Rejected. Do not bring these back:

- Loading xterm.js from a CDN
- Adding npm, a bundler, or `package.json` to fetch it
- Vendoring xterm.js by editing `docs/vendor/marked/`

## Landing TUI

Decided. Not built.

`docs/index.html` is an HTML landing: `body.landing`, `.landing-copy`, a Manual link to `manual.html`. `docs/css/site.css` styles that copy. `spec/tui.md` says the landing page is itself a rich TUI: a cool ANSI/ASCII logo, a game selection menu (NetHack / Brogue), and a help screen, all drawn through xterm.js. Meat Bag approved the help copy, including the menu keys, and the logo wordmark. This item replaces the HTML landing with that TUI. It does not start a game. Logo art is the approved wordmark in the Logo art item. Help-screen copy is the approved text in the Help-screen copy item.

**Landing is the TUI**

- A Meat Bag opens `docs/index.html` (http://localhost:8000/ or https://ctrl-die.stupid.systems/) and sees xterm.js, not the current HTML heading and Manual button as the play surface.
- The TUI shows the ANSI/ASCII logo, a menu whose choices are NetHack and Brogue, and a help screen. Those three surfaces are named in `spec/tui.md` and `docs/md/tui.md`.
- Menu keys from the approved help copy: `n` NetHack, `b` Brogue, letters or arrows move, Enter starts, `?` help, Esc or `q` leave.
- Shell JS goes in `docs/js/`. Shell CSS goes in `docs/css/`. xterm.js comes from the vendored copy in `docs/vendor/`. Reuse that layout from `AGENTS.md`. Do not add a bundler.
- Choosing NetHack or Brogue starts the chosen vendored port. Do not load a game from a CDN. Do not invent a different port.
- Draw the approved help copy on the help screen. Draw the approved logo wordmark from the Logo art item. No die.
- The player-facing manual is a TUI screen, not `docs/manual.html`. See the Player manual item.

**Files:** `docs/index.html` (landing becomes the TUI host). `docs/js/` (new TUI shell). `docs/css/site.css` or another file under `docs/css/` (TUI layout). `docs/vendor/` (load vendored xterm.js). Not `docs/manual.html` as the player manual. Not `docs/CNAME`. Not `spec/` in this notes sense: product wording already lives in `spec/tui.md`.

**Tests:** No test recipe. After `just docs`, http://localhost:8000/ draws through xterm.js and shows the approved Ctrl-Die wordmark, NetHack / Brogue menu, and help. The logo is block shades with the approved ANSI colors, and it has no die. `n`, `b`, letters or arrows, Enter, `?`, Esc, and `q` match the approved help copy. `?` opens help. Esc or `q` leaves help. The help screen shows the approved help text. View source / network: xterm.js is local. The old HTML-only landing is gone as the play surface.

Rejected. Do not bring these back:

- Keeping the current HTML marketing landing as the play surface
- Drawing the menu in HTML widgets beside or instead of xterm.js
- A third game, a settings page, or other menu entries the spec does not name
- Sending the player to `docs/manual.html` for help or the manual
- Inventing or redrawing the approved logo
- Adding a die to the logo
- Rewriting the approved help copy
- Putting TUI code in `docs/js/manual.js`

## Player manual

Decided. Not built.

Today the player manual is HTML: `docs/index.html` links to `manual.html`, `README.md` links to `https://ctrl-die.stupid.systems/manual.html`, and `docs/manual.html` renders `docs/md/*.md` through `docs/js/manual.js` and `docs/vendor/marked/marked.min.js`. Meat Bag decided the player-facing manual is drawn in the landing TUI through xterm.js. `docs/manual.html` is not the player manual.

**Manual is a TUI screen**

- A Meat Bag opens the manual from the landing TUI and reads it in xterm.js.
- `?` opens help. The manual is the player-facing manual, not a second HTML site. Esc or `q` leaves the manual screen.
- Reuse the manual text already in `docs/md/`: `overview.md`, `tui.md`, `games.md`, `saves.md`, `site.md`. `docs/js/manual.js` `pages` already names those ids. Do not invent new manual chapters.
- Do not keep `docs/manual.html` as the path a player is sent to. This item does not decide whether those HTML files stay in the tree for Clankers. Do not delete them unless Meat Bag asks.
- `docs/md/tui.md` and other manual pages will need to match shipped TUI behavior when that behavior ships. This notes file does not edit them.

**Files:** `docs/js/` (TUI manual screen on the landing shell). `docs/md/` (existing manual source). `docs/index.html` (no player link whose only destination is `manual.html`). Not `docs/manual.html` as the player surface. Not `docs/CNAME`. Not `README.md` in this notes turn.

**Tests:** No test recipe. After `just docs`, from the landing TUI the player can open the manual and read it in xterm.js. Opening http://localhost:8000/manual.html is not the player path. Esc or `q` returns from the manual screen.

Rejected. Do not bring these back:

- Keeping `docs/manual.html` as the player manual
- Drawing the manual in HTML beside xterm.js
- Inventing manual chapters that are not in `docs/md/`

## Logo art

Decided. Not built.

Meat Bag approved the logo in `/cursor/stores/self/docs/logo-draft.md`. The tree has no logo yet. `spec/tui.md` names a cool ANSI/ASCII logo on the landing TUI. The approved mark is a stylized Ctrl-Die wordmark only. No die. Block shades. Draw it in xterm.js. CP437 shades and halves: `░ ▒ ▓ █ ▀ ▄ ▌`. Width 70 columns. This item records the approved plain-block art and ANSI colors so a later Clanker can draw them. Do not redraw them.

**ANSI colors**

xterm.js SGR, 16-color. Reset with `ESC[0m` after each run.

| Part | Glyphs | SGR | Color |
| --- | --- | --- | --- |
| Face and bevel | `█ ▀ ▄ ▌` | `ESC[1;97m` | bright white |
| Near shadow | `▓` | `ESC[0;36m` | cyan |
| Mid shadow | `▒` | `ESC[0;34m` | blue |
| Far shadow | `░` | `ESC[1;30m` | bright black |
| Reset | | `ESC[0m` | default |

Bars use the same glyph-to-SGR map.

**Approved plain-block art**

```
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

- A Meat Bag opens the landing TUI and sees this wordmark, drawn through xterm.js, with the ANSI colors above.
- No die. No other logo.
- Do not invent a second mark.

**Files:** `docs/js/` (logo on the TUI shell). `docs/index.html` (TUI host). Not `docs/manual.html`. Not `docs/CNAME`. Not `spec/` in this notes turn.

**Tests:** No test recipe. After `just docs`, the landing TUI shows this wordmark in xterm.js: block shades, bright white face, cyan near shadow, blue mid shadow, bright black far shadow, no die.

Rejected. Do not bring these back:

- A die beside or above the wordmark
- The earlier figlet-style draft
- Redrawing the approved plain-block art
- Waiting on a logo draft that Meat Bag already approved

## Help-screen copy

Decided. Not built.

Meat Bag approved the help copy. The source of that approval is `/cursor/stores/self/docs/help-copy.md`. The tree has no help screen yet. `spec/tui.md` names a help screen. `?` opens help. Esc or `q` leaves it. This item records the approved words so a later Clanker can draw them. Do not rewrite them.

**Approved menu and help**

Menu:

```
  n  NetHack
  b  Brogue
  ?  help

  letters or arrows    move
  Enter                start
  ?                    help
  Esc or q             leave
```

Help:

```
  Ctrl-Die

  Start a game
    On the menu, pick NetHack or Brogue
    with n, b, or the arrows. Enter starts.

  Leave a game
    Quit or save inside the game.
    You return to this menu.

  Switch games
    Leave the current game, then pick
    the other one from the menu.

  ?          this help
  Esc or q   leave this screen
```

- A Meat Bag presses `?` and sees the approved help text in the landing TUI.
- Esc or `q` leaves the help screen.
- The menu uses the approved menu text and keys above.
- Draw this copy through xterm.js. Do not put it on `docs/manual.html`.

**Files:** `docs/js/` (help and menu text on the TUI shell). `docs/index.html` (TUI host). Not `docs/manual.html`. Not `docs/CNAME`. Not `spec/` in this notes turn.

**Tests:** No test recipe. After `just docs`, `?` on the landing TUI shows the approved help text above, including `n`, `b`, Enter, Esc or `q`. Esc or `q` leaves help.

Rejected. Do not bring these back:

- Waiting on help copy that Meat Bag already approved
- Rewriting the approved help or menu text
- Drawing help as HTML on `docs/manual.html`

## NetHack WASM

Decided. Not built.

Meat Bag chose `guillaumebrunerie/nethackweb`. That port ships `build/nethack.js` and `build/nethack.wasm`. Saves: `/save` on IDBFS, `FS.syncfs`. The WASM binary is NGPL. The playable UI is React, not xterm.js. The tree has no NetHack files today. `spec/games.md`: Ctrl-Die runs NetHack from an existing Emscripten/WebAssembly port, fully client-side, with game code and data loaded from files served with the site. `spec/tui.md`: everything the player sees is rendered through xterm.js. Wiring this React port into xterm.js is extra work. Do not invent that glue here.

**Vendor nethackweb's WASM build**

- A later Clanker copies `build/nethack.js` and `build/nethack.wasm` from `guillaumebrunerie/nethackweb` into `docs/vendor/`, with the NGPL text beside them.
- Game files load from this origin. No CDN.
- Do not vendor the React app as the Ctrl-Die shell. Ctrl-Die stays vanilla HTML/CSS/JS. The React UI is not xterm.js.
- Do not invent the xterm.js glue. If a later session cannot show NetHack through xterm.js without new glue, stop and ask.
- Saves stay on this port's `/save` IDBFS and `FS.syncfs`. See IndexedDB saves.

**Files:** `docs/vendor/` (vendored `nethack.js`, `nethack.wasm`, NGPL text). `docs/js/` only as the existing shell layout from `AGENTS.md`. Not the nethackweb React/TypeScript/Vite tree as the site. Not `docs/CNAME`. Not `spec/` in this notes turn.

**Tests:** No test recipe. After `just docs`, choosing NetHack loads `nethack.js` and `nethack.wasm` from this origin under `docs/vendor/`, with no CDN request. The vendored tree includes the NGPL text.

Rejected. Do not bring these back:

- A different NetHack port
- Loading nethackweb from GitHub Pages or any CDN
- Shipping the React UI as the Ctrl-Die player surface
- Inventing xterm.js glue in this handoff

## Brogue WASM

Decided. Not built.

Meat Bag chose `brturn/BrogueCE` branch `brogue-js` (Brogue CE 1.16). That port ships `brogue.js` and `brogue.wasm`. Saves: IDBFS `/brogue` with `autoPersist`. License: AGPL-3.0. The playable UI is canvas, not xterm.js. The tree has no Brogue files today. `spec/games.md`: Ctrl-Die runs Brogue from an existing Emscripten/WebAssembly port, fully client-side, with game code and data loaded from files served with the site. `spec/tui.md`: everything the player sees is rendered through xterm.js. Wiring this canvas port into xterm.js is extra work. Do not invent that glue here.

**Vendor BrogueJS CE 1.16**

- A later Clanker copies `brogue.js` and `brogue.wasm` from `brturn/BrogueCE` branch `brogue-js` into `docs/vendor/`, with AGPL-3.0 beside them. The default branch of that fork is `master`; the WASM port is on `brogue-js`.
- Game files load from this origin. No CDN.
- Do not vendor the canvas HTML shell as the Ctrl-Die play surface. The canvas UI is not xterm.js.
- Do not invent the xterm.js glue. If a later session cannot show Brogue through xterm.js without new glue, stop and ask.
- Saves stay on this port's IDBFS `/brogue` `autoPersist`. See IndexedDB saves.

**Files:** `docs/vendor/` (vendored `brogue.js`, `brogue.wasm`, AGPL-3.0 text). `docs/js/` only as the existing shell layout from `AGENTS.md`. Not `docs/CNAME`. Not `spec/` in this notes turn.

**Tests:** No test recipe. After `just docs`, choosing Brogue loads `brogue.js` and `brogue.wasm` from this origin under `docs/vendor/`, with no CDN request. The vendored tree includes AGPL-3.0.

Rejected. Do not bring these back:

- A different Brogue port, including older BrogueJS 1.7.4
- Loading Brogue from GitHub Pages or any CDN
- Shipping the canvas UI as the Ctrl-Die player surface
- Inventing xterm.js glue in this handoff

## IndexedDB saves

Decided. Not built.

No save code exists in this repo. `spec/saves.md`: saves persist in IndexedDB in the browser. A reload keeps the player's progress for each game. `docs/md/saves.md`: saves stay in this browser, in IndexedDB; close the tab and come back later and the games can pick up from those saves. Meat Bag chose ports that already use IDBFS, which is IndexedDB: nethackweb mounts `/save` on IDBFS and calls `FS.syncfs`; BrogueJS mounts `/brogue` on IDBFS with `autoPersist`. This item keeps those existing IDBFS saves. It does not invent a second database name, object-store name, or key.

**Reload keeps progress for each game**

- A Meat Bag plays, closes the tab or reloads, opens Ctrl-Die again, and that game can pick up from the save in this browser.
- Persistence is IndexedDB. Not `localStorage`. Not a server.
- Each game keeps its own progress (`spec/saves.md`: "for each game").
- Reuse nethackweb `/save` IDBFS and `FS.syncfs`. Reuse BrogueJS `/brogue` IDBFS `autoPersist`. Spec still wants IndexedDB; IDBFS already is IndexedDB.
- Do not invent a second save format, and do not invent xterm.js glue in order to save.
- Saves cannot be finished before the WASM games are vendored. Order is above.

**Files:** vendored port files under `docs/vendor/` (keep each port's IDBFS mount). `docs/js/` only if the shell must load those ports. Not `docs/CNAME`.

**Tests:** No test recipe. After `just docs`, start a game, make progress, reload http://localhost:8000/, return to that game: progress is still there. Repeat for the other game. DevTools Application → IndexedDB shows the save data. A different browser profile does not see it.

Rejected. Do not bring these back:

- `localStorage` or cookies as the save store
- A backend or cloud save
- One shared save blob that mixes NetHack and Brogue
- Inventing a second IndexedDB store beside the ports' IDBFS
- Inventing xterm.js glue as part of save work

## Switch and return

Decided. Not built.

No game session exists, so there is nothing to leave. `spec/tui.md`: from a game, the player can exit back to the menu. The player can switch between the two games and return to the landing TUI at any time. `docs/md/tui.md`: leave a game to return to the menu; switch games or go back to the landing screen whenever you want. Meat Bag decided Esc or `q` leaves a screen. This item adds that session switch after both games and the landing TUI exist.

**Leave a game, switch, return**

- From NetHack, quit or save inside the game. The player returns to the menu. That is the approved help copy.
- From Brogue, quit or save inside the game. The player returns to the menu.
- From the menu, `n`, `b`, letters or arrows, and Enter pick and start the other game.
- Esc or `q` leaves a TUI screen such as help or the menu.
- `?` opens help. While a named WASM game is running, that port still owns its own keys. Do not guess a second leave-game key beyond quit or save inside the game.
- Reuse the landing TUI menu from the landing item. Do not add a second HTML game picker.
- Saves must still be there after a switch or a return (`spec/saves.md`). Do not wipe IndexedDB on exit unless the named port already does that as its own quit.

**Files:** `docs/js/` (session switch on the TUI/game shell). `docs/index.html` (still the one play page). Not a second site. Not `docs/manual.html`. Not `docs/CNAME`.

**Tests:** No test recipe. After `just docs`, play NetHack, quit or save inside the game, confirm the menu is back, start Brogue with `b` or the arrows and Enter, quit or save, confirm the landing TUI can be reached. Reload and confirm each game's save still loads.

Rejected. Do not bring these back:

- Separate HTML pages per game as the way to switch
- A browser back-button-only exit with no in-TUI return
- A leave-game path other than quit or save inside the game, unless Meat Bag decides otherwise
- Ignoring the approved help copy keys on the menu

## Open questions

These stay questions. Do not write build steps for them.

- Wiring the chosen canvas/React ports into xterm.js is extra work. The glue is not specified. Do not invent it. If a later session cannot meet `spec/tui.md` without that glue, stop and ask.
