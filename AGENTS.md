# AGENTS.md

Read `HANDOFF.md` at the start of a session. Close each unit in that file: off **Open** when that list exists, top index matches when that file has an index, **Landed**, and a live-check line when the item named one. Mark **Live-checked** only after Meat Bag says the check passed. When Meat Bag asks for the open list, and again before the next item, pause on any unconfirmed live check. Rule: [`.cursor/rules/handoff.mdc`](.cursor/rules/handoff.mdc).

## Source of truth

`spec/` is the source of truth. Do not invent features that are not in the spec.

Human manual: `docs/md/`. Landing: `docs/index.html`.

License: Ctrl-Die is SPL-1.0. Each vendored game keeps its own license. Do not stamp SPL-1.0 on vendored game files. 2048 is Ctrl-Die code and stays SPL-1.0. Corresponding source for 2048, NetHack, Brogue, and Tetris ships with the site under `/docs` so Pages can serve it.

## Readers

Meat Bags and Clankers both read and change this repo. Write so either can maintain it without the session that created it.

Use this language's ordinary layout, the one its own tooling creates. Do not invent another structure.

Names, files, and comments should be clear without a chat transcript.

Vanilla HTML, CSS, and JS. The site is `docs/`: `index.html` is the landing, `js/` and `css/` hold the shell, `vendor/` holds third-party copies. No bundler and no `package.json`. GitHub Pages publishes `/docs`.

## Constraints

Fully client-side. Vanilla HTML/CSS/JS only. Vendor every third-party file (xterm.js, WASM builds, and the rest); no CDNs. Everything the player sees is drawn through xterm.js. Saves persist in IndexedDB. Ctrl-Die is SPL-1.0. Each vendored game keeps its own license. Do not stamp SPL-1.0 on vendored game files. 2048 is Ctrl-Die code and stays SPL-1.0. Corresponding source for 2048, NetHack, Brogue, and Tetris ships with the site under `/docs`.
