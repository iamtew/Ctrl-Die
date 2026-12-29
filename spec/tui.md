# Terminal

Everything the player sees is rendered through xterm.js, including NetHack and Brogue.

The landing page is itself a rich TUI. It shows a cool ANSI/ASCII logo, a game selection menu (NetHack / Brogue), and a help screen.

From a game, the player can exit back to the menu. The player can switch between the two games and return to the landing TUI at any time.

The landing sits in a CRT bezel. The bottom of that bezel has three controls, left to right: home, VFX, and degauss. VFX is the old-school CRT glass. Home opens the landing menu, including from a game. On a desktop pointer, hovering a bezel key shows Home, VFX, or Degauss. VFX has an off face and an on face. Degauss shears the image inside the glass, plays a short CRT degauss sound, and turns VFX on if it is off. The bezel stays still.
