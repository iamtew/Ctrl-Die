# Games

Play 2048, Brogue, NetHack, or Tetris. Each game runs in the browser from a WebAssembly build of a TTY game. Nothing is sent to a game server. The games draw through the same terminal as the landing menu.

On the menu, `2` starts 2048, `b` starts Brogue, `n` starts NetHack, and `t` starts Tetris. Games fill two columns top to bottom under the logo: 2048 and Brogue, then NetHack and Tetris. The manual sits alone in the third column. You can also move with `h` `j` `k` `l` or the arrows and press Enter. Click a menu entry to open it.

Quit or save inside the game to return to the menu. The home button on the CRT also opens the menu. Help on the bezel opens the manual over the game; closing it returns to the game.

2048 uses `h` `j` `k` `l` and the arrow keys. `s` saves and leaves. `r` starts a new board. `q` quits.

Tetris uses the arrow keys. Up rotates. Down drops. Space holds. `p` pauses. `s` saves and leaves. `q` quits.

2048 is Ctrl-Die code and stays SPL-1.0. NetHack stays under the NetHack General Public License. Brogue stays under AGPL-3.0. Tetris stays under BSD-3-Clause. The corresponding source for the games ships with this site. See [Licenses](licenses.md).
