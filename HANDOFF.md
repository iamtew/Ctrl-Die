# HANDOFF

## Goal

Ctrl-Die is a fully terminal-style website. The landing page is a rich TUI drawn through xterm.js, with an ANSI/ASCII logo, a NetHack / Brogue menu, and a help screen. Both games run from existing Emscripten/WebAssembly ports, fully client-side. Saves persist in IndexedDB. The player can switch games and return to the landing TUI at any time.

## Current state

Skeleton only. Docs site, spec, agents notes, Justfile, SPL-1.0. No TUI, no vendored xterm.js, no WASM builds.

GitHub Pages custom domain is `ctrl-die.stupid.systems` (`docs/CNAME`). Public DNS already has a CNAME to `iamtew.github.io`. The site serves at https://ctrl-die.stupid.systems. Enforce HTTPS is still off in Pages settings.

## Next

- Landing TUI through xterm.js: ANSI/ASCII logo, game selection (NetHack / Brogue), help screen
- Run NetHack and Brogue from existing Emscripten/WebAssembly ports, fully client-side
- Persist saves in IndexedDB
- Switch between games and return to the landing TUI at any time, including exit from a game back to the menu
- Vendor all third-party code; no CDNs
- Vanilla HTML/CSS/JS only
