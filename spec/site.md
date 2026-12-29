# Site

Vanilla HTML, CSS, and JS only. No TypeScript, no bundler, no framework.

Vendor all third-party code in the repo: xterm.js, the TTY WASM builds, and any other library the site needs. Do not load scripts, fonts, or game binaries from a CDN.

The published site is static files. GitHub Pages serves `/docs`.

Ctrl-Die is SPL-1.0. Each vendored game keeps its own license. Do not stamp SPL-1.0 on game files.

Corresponding source for NetHack, Brogue, and Tetris ships with the site under `/docs`, so Pages can serve it beside the binaries. Each game lives in `docs/vendor/<game>/` with that game's license text and corresponding source. `docs/NOTICE.txt` lists the licenses and the paths Pages serves.
