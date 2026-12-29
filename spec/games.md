# Games

Ctrl-Die runs NetHack and Brogue.

NetHack is vanilla NetHack 5.0 rebuilt to WebAssembly with the `win/tty` window port. Brogue is Brogue CE rebuilt to WebAssembly with `TERMINAL=YES`. Ctrl-Die bridges each game to vendored xterm.js with its own PTY bridge. The games are drawn through xterm.js.

The site is fully client-side. There is no backend. Game code and data load from files served with the site.
