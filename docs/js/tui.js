(function () {
  // Landing TUI. Everything the player sees is drawn through xterm.js.
  // Logo art, menu text, and help text are the approved copies in HANDOFF.md.
  // Enter, n, and b start a TTY WASM game through the PTY bridge.
  // The player manual is a TUI screen. Source is docs/md/. Players skip manual.html.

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

  var BASE_FONT = 15;
  var term = new Terminal({
    cols: 80,
    rows: 32,
    convertEol: true,
    cursorBlink: false,
    fontFamily: "ui-monospace, Consolas, monospace",
    fontSize: BASE_FONT,
    theme: { background: "#0c0c0c" }
  });

  // Same ids and titles as docs/js/manual.js. Do not invent chapters.
  var PAGES = [
    { id: "overview", title: "Overview" },
    { id: "tui", title: "Terminal" },
    { id: "games", title: "Games" },
    { id: "saves", title: "Saves" },
    { id: "site", title: "Site" },
    { id: "licenses", title: "Licenses" }
  ];

  var screen = "menu";
  var selected = 0; // 0 NetHack, 1 Brogue
  var page = 0; // index into PAGES while the manual is open
  var mdCache = {};
  var loadGen = 0; // drop a fetch that finishes after the player left
  var helpBack = "menu"; // where Esc or q on help returns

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

  // Clear in the same write stream as the next draw. term.reset() is async and
  // a fast m then q can leave the old screen in scrollback, which scrolls.
  function clearScreen() {
    term.write("\x1b[0m\x1b[2J\x1b[3J\x1b[H\x1b[?25l");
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
    clearScreen();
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
    // Approved menu words stay as they are. m is the extra line under that block.
    // No blank line here: logo + menu + m is 32 rows. A 33rd writeln scrolls the TUI.
    term.writeln("  m  manual");
  }

  function drawHelp() {
    screen = "help";
    clearScreen();
    writeLines(HELP);
  }

  // Markdown the six manual pages actually use: headings, lists, links, ticks.
  function plainMd(text) {
    return text
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, function (_, label, href) {
        var file = href.replace(/^\.\.\//, "").replace(/^\.\//, "");
        var hash = file.indexOf("#");
        if (hash !== -1) file = file.slice(0, hash);
        if (/\.md$/i.test(file)) return label;
        // Same words as the file name: keep the label once.
        if (label === file || label === file.split("/").pop()) return label;
        return label + " (" + file + ")";
      })
      .replace(/`([^`]+)`/g, "$1")
      .replace(/^#+\s*/, "");
  }

  function wrapLine(line, width) {
    var indent = (line.match(/^\s*/) || [""])[0];
    // List items hang so a wrapped line does not sit under the bullet.
    var hang = /^\s*-\s/.test(line) ? indent + "  " : indent;
    var words = line.slice(indent.length).split(/\s+/).filter(Boolean);
    var out = [];
    var prefix = indent;
    var cur = indent;
    var i;
    var word;
    if (!words.length) return [""];
    for (i = 0; i < words.length; i++) {
      word = words[i];
      if (cur !== prefix && (cur + " " + word).length > width) {
        out.push(cur);
        prefix = hang;
        cur = hang + word;
      } else if (cur === prefix) {
        cur = prefix + word;
      } else {
        cur += " " + word;
      }
    }
    out.push(cur);
    return out;
  }

  function mdToLines(md) {
    var raw = String(md).replace(/\r\n/g, "\n").split("\n");
    var lines = [];
    var i;
    var wrapped;
    var j;
    for (i = 0; i < raw.length; i++) {
      wrapped = wrapLine(plainMd(raw[i]), 78);
      for (j = 0; j < wrapped.length; j++) lines.push(wrapped[j]);
    }
    while (lines.length && lines[lines.length - 1] === "") lines.pop();
    return lines;
  }

  function drawTabs() {
    var i;
    var title;
    var out = " ";
    for (i = 0; i < PAGES.length; i++) {
      title = PAGES[i].title;
      if (i === page) out += " \x1b[7m " + title + " \x1b[0m";
      else out += "  " + title + " ";
    }
    term.writeln(out);
  }

  function drawManualBody(lines) {
    screen = "manual";
    clearScreen();
    drawTabs();
    term.writeln("");
    writeLines(lines);
    term.writeln("");
    term.writeln("  arrows               move");
    term.writeln("  Esc or q             leave");
  }

  function drawManual() {
    var id = PAGES[page].id;
    var gen = ++loadGen;
    screen = "manual";
    if (mdCache[id]) {
      drawManualBody(mdToLines(mdCache[id]));
      return;
    }
    drawManualBody(["  Loading…"]);
    fetch("md/" + id + ".md", { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error(String(res.status));
        return res.text();
      })
      .then(function (md) {
        mdCache[id] = md;
        if (gen !== loadGen || screen !== "manual") return;
        drawManualBody(mdToLines(md));
      })
      .catch(function () {
        if (gen !== loadGen || screen !== "manual") return;
        drawManualBody(["  Could not load this page."]);
      });
  }

  function openManual() {
    page = 0;
    drawManual();
  }

  function movePage(delta) {
    page = (page + delta + PAGES.length) % PAGES.length;
    drawManual();
  }

  function move(delta) {
    selected = (selected + delta + 2) % 2;
    drawMenu();
  }

  function onMenu(data) {
    if (data === "?") {
      helpBack = "menu";
      drawHelp();
      return;
    }
    if (data === "m" || data === "M") {
      openManual();
      return;
    }
    if (data === "n" || data === "N") {
      selected = 0;
      startGame();
      return;
    }
    if (data === "b" || data === "B") {
      selected = 1;
      startGame();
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
    if (data === "\r") startGame();
  }

  function startGame() {
    var game = selected === 0 ? "nethack" : "brogue";
    screen = "game";
    clearScreen();
    term.write("\x1b[?25h");
    term.writeln("  Starting " + (game === "nethack" ? "NetHack" : "Brogue") + "…");
    var opts = game === "nethack" ? {
      term: term,
      script: "vendor/nethack/nethack.js",
      factory: "createNethack",
      base: "vendor/nethack/",
      cols: 80,
      rows: 24,
      idbMount: "/nethack-idb",
      playDir: "/nh",
      romDir: "/rom",
      needPerm: true,
      args: []
    } : {
      term: term,
      script: "vendor/brogue/brogue.js",
      factory: "createBrogue",
      base: "vendor/brogue/",
      cols: 100,
      rows: 34,
      idbMount: "/brogue-idb",
      playDir: "/brogue",
      files: [{ src: "vendor/brogue/keymap.txt", dest: "keymap.txt" }],
      args: []
    };
    var pending = window.ctrlDiePty.startGame(opts);
    fitTerminal();
    pending.then(function () {
      term.resize(80, 32);
      fitTerminal();
      drawMenu();
    }, function (err) {
      term.resize(80, 32);
      fitTerminal();
      clearScreen();
      term.writeln("  Could not start the game.");
      if (err && err.message) term.writeln("  " + err.message);
      term.writeln("  Esc or q returns to the menu.");
      screen = "game-error";
    });
  }

  function onHelp(data) {
    if (data === "\x1b" || data === "q" || data === "Q") {
      if (helpBack === "manual") drawManual();
      else drawMenu();
    }
  }

  function onManual(data) {
    if (data === "\x1b" || data === "q" || data === "Q") {
      loadGen++;
      drawMenu();
      return;
    }
    if (data === "?") {
      helpBack = "manual";
      drawHelp();
      return;
    }
    if (data === "\x1b[A" || data === "\x1bOA" || data === "\x1b[D" || data === "\x1bOD") {
      movePage(-1);
      return;
    }
    if (data === "\x1b[B" || data === "\x1bOB" || data === "\x1b[C" || data === "\x1bOC") {
      movePage(1);
      return;
    }
  }

  function handle(data) {
    // A paste can arrive as one string. Keys still run one at a time.
    var i;
    if (data.length > 1 && data.charCodeAt(0) !== 0x1b) {
      for (i = 0; i < data.length; i++) handle(data.charAt(i));
      return;
    }
    if (screen === "game") return;
    if (screen === "game-error") {
      if (data === "\x1b" || data === "q" || data === "Q") drawMenu();
      return;
    }
    if (screen === "help") onHelp(data);
    else if (screen === "manual") onManual(data);
    else onMenu(data);
  }

  var host = document.getElementById("terminal");
  term.open(host);

  // Keep 80×32 inside the CRT well. Shrink the font only when the well is
  // smaller than the landing size, so a narrow or short window still shows
  // the whole TUI. Do not grow past the landing font.
  function fitTerminal() {
    var screen = host.querySelector(".xterm-screen");
    if (!screen || !host.clientWidth || !host.clientHeight) return;
    term.options.fontSize = BASE_FONT;
    var cellW = screen.clientWidth / term.cols;
    var cellH = screen.clientHeight / term.rows;
    if (!cellW || !cellH) return;
    var scale = Math.min(
      1,
      host.clientWidth / (cellW * term.cols),
      host.clientHeight / (cellH * term.rows)
    );
    var next = Math.max(6, Math.floor(BASE_FONT * scale));
    if (next !== BASE_FONT) term.options.fontSize = next;
  }

  fitTerminal();
  window.addEventListener("resize", fitTerminal);
  // A click on the bezel would otherwise leave keys dead.
  document.body.addEventListener("click", function () {
    term.focus();
  });
  term.focus();
  term.onData(handle);
  drawMenu();

  window.ctrlDieTerm = term;
  if (window.ctrlDieHarness) window.ctrlDieHarness.attach(term);
})();
