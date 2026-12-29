(function () {
  // Landing TUI. Everything the player sees is drawn through xterm.js.
  // Logo art, menu text, and help text are the approved copies in HANDOFF.md.
  // Games are not rebuilt yet, so Enter on the menu stays here.

  var LOGO = [
    "               ▄▄▄▄▄▄▄▄▄▄▄▄▄▄           ▄▄▄▄▄▄▄▄▄",
    "               █▓▒░░░░░░░░▒▓█         ▄▀▓▒░░░░░▒▓▀▄",
    "               █▒ ██    ██ ▒█       ▄▀▒░  ██  ██ ░▒▀▄",
    "               █▒ ██    ██ ▒█     ▄▀▓▒░     ██   ░▒▓▀▄",
    "               █▒ ██    ██ ▒█       ▀▄▒░  ██  ██ ░▒▄▀",
    "               █▓▒░░░░░░░░▒▓█         ▀▄▓▒░░░░░▒▓▄▀",
    "               ▀▀▀▀▀▀▀▀▀▀▀▀▀▀           ▀▀▀▀▀▀▀▀▀",
    "                ░▒▒▒▒▒▒▒▒▒▒░           ░▒▒▒▒▒▒▒▒▒░",
    "",
    "░▒▓████████████████████████████████████████████████████████████████▓▒░",
    "",
    " ▄▄████▄▄  ▄████████▄ ▄██████▄  ▄█▄           ▄██████▄  ▄██▄ ▄███████▄",
    "▓█▀    ▀█▒ ▀▀▀████▀▀▒ ██▀   ▀█▒ ██▒           ██▀   ▀█▒  ██▒ ██▀▀▀▀▀▀▒",
    "█▌      ░▒    ████ ░▒ ██    ██▒ ██▒           ██    ██▒  ██▒ ██▒      ",
    "█▌            ████ ░▒ ███████▀▒ ██▒      ▓██▓ ██    ██▒  ██▒ ███████ ▒",
    "█▌      ▄▒    ████ ░▒ ██  ▀█▄ ▒ ██▒      ▒██▒ ██    ██▒  ██▒ ██▀▀▀▀▀ ░",
    "▓█▄    ▄█▒    ████ ░▒ ██   ▀█▒░ ██▄▄▄▄        ██▄  ▄█▀▒  ██▒ ██▄▄▄▄▄▄▒",
    " ▀▀████▀▀░    ▀██▀ ░  ▀▀    ▀▀░ ▀█████▒       ▀██████▀░ ▄██▄ ▀███████░",
    "  ░▒▓▓▒▒░     ░▒▒░     ░▒▒  ░▒░  ░▒▒▒▒░        ░▒▒▒▒▒░  ░▒▒░  ░▒▒▒▒▒▒░",
    "",
    "░▒▓████████████████████████████████████████████████████████████████▓▒░"
  ];

  var MENU = [
    "  n  NetHack",
    "  b  Brogue",
    "  ?  help",
    "",
    "  letters or arrows    move",
    "  Enter                start",
    "  ?                    help",
    "  Esc or q             leave"
  ];

  var HELP = [
    "  Ctrl-Die",
    "",
    "  Start a game",
    "    On the menu, pick NetHack or Brogue",
    "    with n, b, or the arrows. Enter starts.",
    "",
    "  Leave a game",
    "    Quit or save inside the game.",
    "    You return to this menu.",
    "",
    "  Switch games",
    "    Leave the current game, then pick",
    "    the other one from the menu.",
    "",
    "  ?          this help",
    "  Esc or q   leave this screen"
  ];

  // Glyph to SGR. Same map as the approved logo. Reset after each run.
  var SGR = {
    "█": "\x1b[1;97m",
    "▀": "\x1b[1;97m",
    "▄": "\x1b[1;97m",
    "▌": "\x1b[1;97m",
    "▓": "\x1b[0;36m",
    "▒": "\x1b[0;34m",
    "░": "\x1b[1;30m"
  };

  var term = new Terminal({
    cols: 80,
    rows: 32,
    convertEol: true,
    cursorBlink: false,
    fontFamily: "ui-monospace, Consolas, monospace",
    theme: { background: "#0c0c0c" }
  });

  var screen = "menu";
  var selected = 0; // 0 NetHack, 1 Brogue

  function colorize(line) {
    var out = "";
    var prev = "";
    var i;
    var ch;
    var sgr;
    for (i = 0; i < line.length; i++) {
      ch = line.charAt(i);
      sgr = SGR[ch] || "";
      if (sgr !== prev) {
        if (prev) out += "\x1b[0m";
        if (sgr) out += sgr;
        prev = sgr;
      }
      out += ch;
    }
    if (prev) out += "\x1b[0m";
    return out;
  }

  function writeLines(lines) {
    var i;
    for (i = 0; i < lines.length; i++) {
      term.writeln(lines[i]);
    }
  }

  function drawLogo() {
    var i;
    for (i = 0; i < LOGO.length; i++) {
      term.writeln(colorize(LOGO[i]));
    }
  }

  function drawMenu() {
    var i;
    var line;
    screen = "menu";
    term.reset();
    term.write("\x1b[?25l");
    drawLogo();
    term.writeln("");
    for (i = 0; i < MENU.length; i++) {
      line = MENU[i];
      // Reverse the chosen game row. The approved words stay the same.
      if ((selected === 0 && i === 0) || (selected === 1 && i === 1)) {
        term.writeln("\x1b[7m" + line + "\x1b[0m");
      } else {
        term.writeln(line);
      }
    }
  }

  function drawHelp() {
    screen = "help";
    term.reset();
    term.write("\x1b[?25l");
    writeLines(HELP);
  }

  function move(delta) {
    selected = (selected + delta + 2) % 2;
    drawMenu();
  }

  function onMenu(data) {
    if (data === "?") {
      drawHelp();
      return;
    }
    if (data === "n" || data === "N") {
      selected = 0;
      drawMenu();
      return;
    }
    if (data === "b" || data === "B") {
      selected = 1;
      drawMenu();
      return;
    }
    if (data === "\x1b[A" || data === "\x1bOA" || data === "\x1b[D" || data === "\x1bOD") {
      move(-1);
      return;
    }
    if (data === "\x1b[B" || data === "\x1bOB" || data === "\x1b[C" || data === "\x1bOC") {
      move(1);
      return;
    }
    // Enter starts the chosen game. The TTY WASM builds are not in the tree yet.
    if (data === "\r") return;
  }

  function onHelp(data) {
    if (data === "\x1b" || data === "q" || data === "Q") drawMenu();
  }

  function handle(data) {
    // A paste can arrive as one string. Keys still run one at a time.
    var i;
    if (data.length > 1 && data.charCodeAt(0) !== 0x1b) {
      for (i = 0; i < data.length; i++) handle(data.charAt(i));
      return;
    }
    if (screen === "help") onHelp(data);
    else onMenu(data);
  }

  term.open(document.getElementById("terminal"));
  term.focus();
  term.onData(handle);
  drawMenu();

  window.ctrlDieTerm = term;
  if (window.ctrlDieHarness) window.ctrlDieHarness.attach(term);
})();
