# Terminal

Everything the player sees is rendered through xterm.js, including NetHack and Brogue.

The landing page is itself a rich TUI. It shows a cool ANSI/ASCII logo, a game selection menu (NetHack / Brogue), and a manual whose first tab is Help.

From a game, the player can exit back to the menu. The player can switch between the two games and return to the landing TUI at any time.

The landing sits in a CRT bezel. On a wide desktop the monitor keeps one width on every page, wide enough for Brogue's full grid, so NetHack and Brogue stay fully visible. Terminal text stays left-aligned in the glass. The left and right case edges show, and the leftover width is a server-rack and computer room drawn in code, with faint clouds and blinking lights. A narrow viewport still fills the visual viewport. The bottom of that bezel has five controls, left to right: home, Help, Settings, VFX, and degauss. VFX is the old-school CRT glass. Home opens the landing menu, including from a game. Help opens the manual as a box-drawing modal over the current screen, including during a game. A second Help click closes it. Settings opens a matching modal with a VFX theme selector and a control that clears saved games after asking. A second Settings click closes it. Opening the other modal switches. Esc or q still closes. Closing either modal returns to whatever was underneath. Those modals use 256-color 234 background and 252 text so they read as a layer over the screen. VFX starts off. The three VFX themes are Teal, Amber, and Green. On a desktop pointer, hovering a bezel key shows Home, Help, Settings, VFX, or Degauss. VFX has an off face and an on face. Degauss shears the image inside the glass, plays a short CRT degauss sound, and turns VFX on if it is off. The bezel stays still.
