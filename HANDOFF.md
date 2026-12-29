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

- `spec/` is the source of truth. Do not invent features, ports, IndexedDB names, logo art, or help copy that the spec does not name.
- Fully client-side. Vanilla HTML, CSS, and JS only. No TypeScript, no bundler, no framework, no `package.json`. Vendor every third-party file. No CDNs.
- Everything the player sees is drawn through xterm.js (`spec/tui.md`, `AGENTS.md`), including the player-facing manual.
- GitHub Pages publishes `/docs`. `docs/.nojekyll` is already there. Leave `docs/CNAME` alone.
- Serve with `just docs` or `just run` (same files). Open http://localhost:8000/. Do not start a second server on that port. `file://` cannot fetch the manual markdown (`docs/js/manual.js`).
- There is no test recipe and no test file. Do not invent one in a later item unless Meat Bag asks. Prove a change by serving `docs/` and using the page.
- Product copy that ships belongs in `spec/` and `docs/md/`. This file is session notes.
- License is SPL-1.0. Keep each vendored tree's own LICENSE beside it, as `docs/vendor/marked/LICENSE.md` already does.
- Help-screen copy is approved. Use the words in the Help-screen copy item. Do not rewrite them.
- Logo art is still a draft. Meat Bag wants block-character shading and a stylized Ctrl-Die. Do not invent that art in this file or in the tree.

Order: vendor xterm.js, then landing TUI (logo still waits on an approved draft; help copy is approved), then player manual in that TUI, then WASM ports once named, then IndexedDB saves, then switch and return. Keys from the approved help copy: `n` NetHack, `b` Brogue, letters or arrows move, Enter starts, `?` help, Esc or `q` leave a screen. `docs/manual.html` is not the player manual. Open questions stay questions.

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

`docs/index.html` is an HTML landing: `body.landing`, `.landing-copy`, a Manual link to `manual.html`. `docs/css/site.css` styles that copy. `spec/tui.md` says the landing page is itself a rich TUI: a cool ANSI/ASCII logo, a game selection menu (NetHack / Brogue), and a help screen, all drawn through xterm.js. Meat Bag approved the help copy, including the menu keys. This item replaces the HTML landing with that TUI. It does not start a game. Logo art still waits on the Logo art item. Help-screen copy is the approved text in the Help-screen copy item.

**Landing is the TUI**

- A Meat Bag opens `docs/index.html` (http://localhost:8000/ or https://ctrl-die.stupid.systems/) and sees xterm.js, not the current HTML heading and Manual button as the play surface.
- The TUI shows the ANSI/ASCII logo, a menu whose choices are NetHack and Brogue, and a help screen. Those three surfaces are named in `spec/tui.md` and `docs/md/tui.md`.
- Menu keys from the approved help copy: `n` NetHack, `b` Brogue, letters or arrows move, Enter starts, `?` help, Esc or `q` leave.
- Shell JS goes in `docs/js/`. Shell CSS goes in `docs/css/`. xterm.js comes from the vendored copy in `docs/vendor/`. Reuse that layout from `AGENTS.md`. Do not add a bundler.
- Choosing NetHack or Brogue starts a game only after the ports are named. Until then the menu can show the two names; it must not load a game from a CDN or invent a port.
- Draw the approved help copy on the help screen. Do not invent logo art; that still waits on an approved draft.
- The player-facing manual is a TUI screen, not `docs/manual.html`. See the Player manual item.

**Files:** `docs/index.html` (landing becomes the TUI host). `docs/js/` (new TUI shell). `docs/css/site.css` or another file under `docs/css/` (TUI layout). `docs/vendor/` (load vendored xterm.js). Not `docs/manual.html` as the player manual. Not `docs/CNAME`. Not `spec/` in this notes sense: product wording already lives in `spec/tui.md`.

**Tests:** No test recipe. After `just docs`, http://localhost:8000/ draws through xterm.js and shows a logo, NetHack / Brogue menu, and help. `n`, `b`, letters or arrows, Enter, `?`, Esc, and `q` match the approved help copy. `?` opens help. Esc or `q` leaves help. The help screen shows the approved help text. View source / network: xterm.js is local. The old HTML-only landing is gone as the play surface.

Rejected. Do not bring these back:

- Keeping the current HTML marketing landing as the play surface
- Drawing the menu in HTML widgets beside or instead of xterm.js
- A third game, a settings page, or other menu entries the spec does not name
- Sending the player to `docs/manual.html` for help or the manual
- Inventing logo art before Meat Bag approves a draft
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

Still a draft. Not approved. No build steps until Meat Bag approves a draft.

`spec/tui.md` only says a cool ANSI/ASCII logo. Meat Bag wants block-character shading and a stylized Ctrl-Die. Do not invent that art in this file. Do not paste placeholder art into HANDOFF or into `docs/`. The landing TUI shows the logo only after a draft is approved.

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
- How a chosen WASM port reads and writes files depends on the port. That mapping stays an open question until the ports are named. After they are named, reuse the port's existing save files and persist those bytes in IndexedDB. Do not invent a second save format.
- Saves cannot be finished before the WASM games run. Order is above.

**Files:** `docs/js/` (save wiring next to the TUI/game shell). Vendored game trees under `docs/` only as needed to point their existing save I/O at IndexedDB. Not `docs/CNAME`.

**Tests:** No test recipe. After `just docs`, start a game, make progress, reload http://localhost:8000/, return to that game: progress is still there. Repeat for the other game. DevTools Application → IndexedDB shows the save data. A different browser profile does not see it.

Rejected. Do not bring these back:

- `localStorage` or cookies as the save store
- A backend or cloud save
- One shared save blob that mixes NetHack and Brogue
- Inventing store names in this handoff before the ports are named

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

- Which existing Emscripten/WebAssembly port of NetHack? `spec/games.md` does not name one.
- Which existing Emscripten/WebAssembly port of Brogue? `spec/games.md` does not name one.
- After the ports are named: how does each port's save I/O map onto IndexedDB? Spec only requires IndexedDB persistence per game.
