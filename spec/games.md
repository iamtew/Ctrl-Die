# Games

Ctrl-Die runs NetHack, Brogue, and Tetris.

NetHack is vanilla NetHack 5.0 rebuilt to WebAssembly with the `win/tty` window port. Brogue is Brogue CE rebuilt to WebAssembly with `TERMINAL=YES`. Tetris is brenns10/tetris rebuilt to WebAssembly as a silent ncurses build. Ctrl-Die bridges each game to vendored xterm.js with its own PTY bridge. The games are drawn through xterm.js.

The site is fully client-side. There is no backend. Game code and data load from files served with the site.

Ctrl-Die stays SPL-1.0. NetHack stays under the NetHack General Public License. Brogue CE stays under AGPL-3.0. Tetris stays under BSD-3-Clause. Do not relicense any game. Do not stamp SPL-1.0 on game files.

When a game binary ships with the site, the corresponding source for that game ships with it. Keep corresponding source for NetHack, Brogue, and Tetris. GitHub Pages serves `/docs`, so that source lives under `/docs` beside the binaries.
