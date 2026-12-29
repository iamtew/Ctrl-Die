# HANDOFF

Session notes, not product yet. Do not implement until asked. A later Clanker has no chat. `spec/` is the source of truth. Human manual: `docs/md/`. Landing: `docs/index.html`.

## Goal

Ctrl-Die is a fully terminal-style website. The landing page is a rich TUI drawn through xterm.js, with an ANSI/ASCII logo, a NetHack / Brogue menu, and a help screen. Both games run from existing Emscripten/WebAssembly ports, fully client-side. Saves persist in IndexedDB. The player can switch games and return to the landing TUI at any time.

## Current state

Skeleton only. Docs site, spec, agents notes, Justfile, SPL-1.0. No TUI, no vendored xterm.js, no WASM builds.

`docs/index.html` is still HTML copy (`body.landing`, heading Ctrl-Die, link to `manual.html`). `docs/manual.html` loads `docs/vendor/marked/marked.min.js` and `docs/js/manual.js`. `docs/js/manual.js` `pages` lists `overview`, `tui`, `games`, `saves`, `site`. `docs/css/site.css` styles that HTML shell. `docs/vendor/` holds only `marked/`. `Justfile` recipes: `default`, `docs`, `run`. Both serve recipes run `python -m http.server 8000 --directory docs`. No test files. No `package.json`. `docs/CNAME` is not in this tree.

## Shipped

- Docs skeleton, spec, Justfile, SPL-1.0, and vendored marked: shipped.
- Vanilla HTML/CSS/JS on the current site (`docs/index.html`, `docs/manual.html`, `docs/js/manual.js`, `docs/css/site.css`, no bundler, no `package.json`): shipped. Keep that constraint on every later item.
- GitHub Pages already serves `/docs` at https://iamtew.github.io/Ctrl-Die/ (`spec/site.md`).
- Custom domain `ctrl-die.stupid.systems` via `docs/CNAME`: pending on another worker. Do not add, edit, or delete `docs/CNAME`.

## Traps

- `spec/` is the source of truth. Do not invent features, ports, keys, IndexedDB names, or help copy that the spec does not name.
- Fully client-side. Vanilla HTML, CSS, and JS only. No TypeScript, no bundler, no framework, no `package.json`. Vendor every third-party file. No CDNs.
- Everything the player sees is drawn through xterm.js (`spec/tui.md`, `AGENTS.md`).
- GitHub Pages publishes `/docs`. `docs/.nojekyll` is already there.
- Serve with `just docs` or `just run` (same files). Open http://localhost:8000/. Do not start a second server on that port. `file://` cannot fetch the manual markdown (`docs/js/manual.js`).
- There is no test recipe and no test file. Do not invent one in a later item unless Meat Bag asks. Prove a change by serving `docs/` and using the page.
- Product copy that ships belongs in `spec/` and `docs/md/`. This file is session notes.
- License is SPL-1.0. Keep each vendored tree's own LICENSE beside it, as `docs/vendor/marked/LICENSE.md` already does.
- Leave `docs/CNAME` alone.

Order: vendor xterm.js, then landing TUI, then WASM ports once named, then IndexedDB saves, then switch and return. Open questions stay questions.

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

`docs/index.html` is an HTML landing: `body.landing`, `.landing-copy`, a Manual link. `docs/css/site.css` styles that copy. `spec/tui.md` says the landing page is itself a rich TUI: a cool ANSI/ASCII logo, a game selection menu (NetHack / Brogue), and a help screen, all drawn through xterm.js. This item replaces the HTML landing with that TUI. It does not start a game.

**Landing is the TUI**

- A Meat Bag opens `docs/index.html` (http://localhost:8000/ or the Pages URL) and sees xterm.js, not the current HTML heading and Manual button as the play surface.
- The TUI shows the ANSI/ASCII logo, a menu whose choices are NetHack and Brogue, and a help screen. Those three surfaces are named in `spec/tui.md` and `docs/md/tui.md`.
- Shell JS goes in `docs/js/`. Shell CSS goes in `docs/css/`. xterm.js comes from the vendored copy in `docs/vendor/`. Reuse that layout from `AGENTS.md`. Do not add a bundler.
- Choosing NetHack or Brogue is the next item, after the ports are named. Until then the menu can show the two names; it must not load a game from a CDN or invent a port.
- Logo art, menu keys, and help-screen wording are not in the spec. Those stay in the open questions below. Do not invent them in this item.

**Files:** `docs/index.html` (landing becomes the TUI host). `docs/js/` (new TUI shell; `docs/js/manual.js` stays the manual loader). `docs/css/site.css` or another file under `docs/css/` (TUI layout). `docs/vendor/` (load vendored xterm.js). Not `docs/manual.html` unless Meat Bag decides the manual is player-facing TUI. Not `spec/` in this notes sense: product wording already lives in `spec/tui.md`. Not `docs/CNAME`.

**Tests:** No test recipe. After `just docs`, http://localhost:8000/ draws through xterm.js and shows a logo, NetHack / Brogue menu, and a way to open help. View source / network: xterm.js is local. The old HTML-only landing is gone as the play surface.

Rejected. Do not bring these back:

- Keeping the current HTML marketing landing as the play surface
- Drawing the menu in HTML widgets beside or instead of xterm.js
- A third game, a settings page, or other menu entries the spec does not name
- Putting TUI code in `docs/js/manual.js`

## NetHack WASM

Open. Which existing Emscripten/WebAssembly port of NetHack to vendor is not named in `spec/games.md`. Do not pick a port, a URL, or a build in this file. No build steps until Meat Bag names the port.

`spec/games.md`: Ctrl-Die runs NetHack. The game uses an existing Emscripten/WebAssembly port. Fully client-side. Game code and data load from files served with the site. `docs/md/games.md` says the same for a player. The tree has no NetHack files today.

When the port is named, the later item vendors that build under `docs/`, loads it from the landing TUI with no CDN, and leaves Brogue, saves, and switch/return to their own items.

## Brogue WASM

Open. Which existing Emscripten/WebAssembly port of Brogue to vendor is not named in `spec/games.md`. Do not pick a port, a URL, or a build in this file. No build steps until Meat Bag names the port.

`spec/games.md`: Ctrl-Die runs Brogue. The game uses an existing Emscripten/WebAssembly port. Fully client-side. Game code and data load from files served with the site. The tree has no Brogue files today.

When the port is named, the later item vendors that build under `docs/`, loads it from the landing TUI with no CDN, and leaves NetHack, saves, and switch/return to their own items.

## IndexedDB saves

Decided. Not built.

No save code exists. `spec/saves.md`: saves persist in IndexedDB in the browser. A reload keeps the player's progress for each game. `docs/md/saves.md`: saves stay in this browser, in IndexedDB; close the tab and come back later and the games can pick up from those saves. This item wires each game's progress to IndexedDB. It does not invent a database name, object-store name, or key; those are not in the spec.

**Reload keeps progress for each game**

- A Meat Bag plays, closes the tab or reloads, opens Ctrl-Die again, and that game can pick up from the save in this browser.
- Persistence is IndexedDB. Not `localStorage`. Not a server.
- Each game keeps its own progress (`spec/saves.md`: "for each game").
- How a chosen WASM port reads and writes files (Emscripten FS, IDBFS, or the port's own save path) depends on the port. Do not guess that mapping until the ports are named. After they are named, reuse the port's existing save files and persist those bytes in IndexedDB. Do not invent a second save format.
- Saves cannot be finished before the WASM games run. Order is above.

**Files:** `docs/js/` (save wiring next to the TUI/game shell). Vendored game trees under `docs/` only as needed to point their existing save I/O at IndexedDB. Not `docs/js/manual.js`. Not `spec/saves.md` unless shipped behavior needs a spec line. Not `docs/CNAME`.

**Tests:** No test recipe. After `just docs`, start a game, make progress, reload http://localhost:8000/, return to that game: progress is still there. Repeat for the other game. DevTools Application → IndexedDB shows the save data. A different browser profile does not see it.

Rejected. Do not bring these back:

- `localStorage` or cookies as the save store
- A backend or cloud save
- One shared save blob that mixes NetHack and Brogue
- Inventing store names in this handoff before the ports are named

## Switch and return

Decided. Not built.

No game session exists, so there is nothing to leave. `spec/tui.md`: from a game, the player can exit back to the menu. The player can switch between the two games and return to the landing TUI at any time. `docs/md/tui.md`: leave a game to return to the menu; switch games or go back to the landing screen whenever you want. This item adds that session switch after both games and the landing TUI exist.

**Leave a game, switch, return**

- From NetHack, the player can exit back to the menu.
- From Brogue, the player can exit back to the menu.
- From the menu, the player can start the other game.
- The player can return to the landing TUI at any time.
- The key, command, or control that means "exit" / "switch" is not named in the spec. That stays an open question. Do not guess Escape, a menu hotkey, or an in-game quit alias here.
- Reuse the landing TUI menu from the landing item. Do not add a second HTML game picker.
- Saves must still be there after a switch or a return (`spec/saves.md`). Do not wipe IndexedDB on exit unless the named port already does that as its own quit.

**Files:** `docs/js/` (session switch on the TUI/game shell). `docs/index.html` (still the one play page unless Meat Bag decides otherwise). Not a second site. Not `docs/js/manual.js`. Not `docs/CNAME`.

**Tests:** No test recipe. After `just docs`, play NetHack, leave to the menu, open Brogue, leave to the menu, confirm the landing TUI is back. Reload and confirm each game's save still loads.

Rejected. Do not bring these back:

- Separate HTML pages per game as the way to switch
- A browser back-button-only exit with no in-TUI return
- Guessing Escape or any other key the spec does not name

## Open questions

These stay questions. Do not write build steps for them.

- Which existing Emscripten/WebAssembly port of NetHack? `spec/games.md` does not name one.
- Which existing Emscripten/WebAssembly port of Brogue? `spec/games.md` does not name one.
- What ANSI/ASCII logo art? `spec/tui.md` only says a cool ANSI/ASCII logo.
- What keys or commands move the menu, open help, leave help, exit a game, and switch games? The spec names the screens and the return, not the keys.
- What text is on the help screen? `spec/tui.md` names a help screen and does not give the copy.
- `spec/tui.md` and `AGENTS.md` say everything the player sees is drawn through xterm.js. `AGENTS.md` also names `docs/md/` as the human manual and `docs/index.html` as the landing. `README.md` and `docs/index.html` still point at HTML `manual.html`. Does the player-facing manual stay HTML `docs/manual.html`, or must it be drawn through xterm.js too?
- After the ports are named: how does each port's save I/O map onto IndexedDB? Spec only requires IndexedDB persistence per game.
