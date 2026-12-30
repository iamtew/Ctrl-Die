(function () {
  // Landing TUI. Everything the player sees is drawn through xterm.js.
  // Logo art, menu text, and help text are the approved copies in HANDOFF.md.
  // 2, b, n, t, and Enter on a game row start a TTY WASM game through the PTY bridge.
  // Enter on m manual opens the combined manual. ? opens that manual on Help.
  // hjkl move like the arrows. Hover highlights a menu entry. Click opens that entry.
  // Game mouse stays in pty.js. The player manual is a TUI screen. Source is
  // docs/md/, plus the Help tab. Players skip manual.html.

  // Four square dice above the wordmark. Faces left to right: 1, 3, 4, 6.
  // Double box-drawing frames the face. Half-block pips stay separate.
  // Inner ▓▒░ is the face shade. Right-side ▒ matches the wordmark side shade.
  var LOGO = [
    "    ╔══════════╗▒   ╔══════════╗▒   ╔══════════╗▒   ╔══════════╗▒",
    "    ║▓▒░░░░░░▒▓║▒   ║▓▒░░░░░░▒▓║▒   ║▓▒░░░░░░▒▓║▒   ║▓▒░░░░░░▒▓║▒",
    "    ║▒        ▒║▒   ║▒▀▀      ▒║▒   ║▒ ▀▀  ▀▀ ▒║▒   ║▒ ▀▀  ▀▀ ▒║▒",
    "    ║▒   ▀▀   ▒║▒   ║▒   ▀▀   ▒║▒   ║▒        ▒║▒   ║▒ ▀▀  ▀▀ ▒║▒",
    "    ║▒        ▒║▒   ║▒      ▀▀▒║▒   ║▒ ▀▀  ▀▀ ▒║▒   ║▒ ▀▀  ▀▀ ▒║▒",
    "    ║▓▒░░░░░░▒▓║▒   ║▓▒░░░░░░▒▓║▒   ║▓▒░░░░░░▒▓║▒   ║▓▒░░░░░░▒▓║▒",
    "    ╚══════════╝▒   ╚══════════╝▒   ╚══════════╝▒   ╚══════════╝▒",
    "     ░▒▒▒▒▒▒▒▒░      ░▒▒▒▒▒▒▒▒░      ░▒▒▒▒▒▒▒▒░      ░▒▒▒▒▒▒▒▒░",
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

  // Games stay alphabetical. Manual is not in this list.
  var GAMES = [
    { key: "2", id: "2048", label: "2048" },
    { key: "b", id: "brogue", label: "Brogue" },
    { key: "n", id: "nethack", label: "NetHack" },
    { key: "t", id: "tetris", label: "Tetris" }
  ];
  GAMES.sort(function (a, b) {
    if (a.label < b.label) return -1;
    if (a.label > b.label) return 1;
    return 0;
  });
  // Manual is its own last column. Same "k  name" as a game entry.
  var MANUAL_ITEM = { key: "m", label: "manual" };
  // First column starts on the white █ of the logo bar. One space in from
  // the old two-space indent, so the letter is not on the cyan ▓ cap.
  var MENU_INDENT = 3;
  // Last highlight ends four columns before the logo's right edge, still
  // on the white █ and not in the cyan ▓▒░ caps.
  var MENU_RIGHT_TRIM = 4;
  // Two game columns, filled top to bottom. Manual is the third column.
  var GAME_COLS = 2;
  var MENU_HINTS = [
    "",
    // h left, j down, k up, l right. Arrows sit in that same order.
    // Same indent as the menu letters.
    "   h j k l  ← ↓ ↑ →     move",
    "   Enter                start",
    "   ?                    help",
    // q still leaves. The drawn hint says Esc so the q descender is gone.
    "   Esc                  leave"
  ];
  var HELP = [
    "  Ctrl-Die",
    "",
    "  Start a game",
    "    On the menu, pick 2048, Brogue,",
    "    NetHack, or Tetris with 2, b, n, t,",
    "    or the arrows. Enter starts.",
    "",
    "  Leave a game",
    "    Quit or save inside the game.",
    "    You return to this menu.",
    "",
    "  Switch games",
    "    Leave the current game, then pick",
    "    the other one from the menu.",
    "",
    "  Bezel",
    "    Help opens this manual over the current screen.",
    "    Settings picks a VFX theme or clears saved games.",
    "",
    "  ?          this help",
    "  Esc        leave this screen"
  ];

  // Glyph to SGR. Same map as the approved logo. Reset after each run.
  // Box-drawing frames use the same bright white as the face and bevel.
  var SGR = {
    "█": "\x1b[1;97m",
    "▀": "\x1b[1;97m",
    "▄": "\x1b[1;97m",
    "▌": "\x1b[1;97m",
    "╔": "\x1b[1;97m",
    "╗": "\x1b[1;97m",
    "╚": "\x1b[1;97m",
    "╝": "\x1b[1;97m",
    "═": "\x1b[1;97m",
    "║": "\x1b[1;97m",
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

  // Help is the first tab. The rest match docs/js/manual.js. Do not invent chapters.
  var PAGES = [
    { id: "help", title: "Help" },
    { id: "overview", title: "Overview" },
    { id: "tui", title: "Terminal" },
    { id: "games", title: "Games" },
    { id: "saves", title: "Saves" },
    { id: "site", title: "Site" },
    { id: "licenses", title: "Licenses" }
  ];

  var screen = "menu";
  // 0 2048, 1 Brogue, 2 NetHack, 3 Tetris, then manual. Games stay alphabetical.
  var selected = 0;
  var MENU_ITEMS = GAMES.length + 1;
  var page = 0; // index into PAGES while the manual is open
  var mdCache = {};
  var loadGen = 0; // drop a fetch that finishes after the player left
  var leaveRow = -1; // row of the Esc leave hint on the manual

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
  // A game can leave VT200 mouse tracking and application cursor keys on.
  // Turn both off so landing clicks stay DOM events and arrows stay CSI.
  function clearScreen() {
    term.write("\x1b[0m\x1b[2J\x1b[3J\x1b[H\x1b[?25l\x1b[?1000l\x1b[?1002l\x1b[?1003l\x1b[?1006l\x1b[?1l");
  }

  function drawLogo() {
    var i;
    for (i = 0; i < LOGO.length; i++) {
      term.writeln(colorize(LOGO[i]));
    }
  }

  // Edge paints a blue caret from a writable focused helper textarea even
  // when that field is opacity 0. caret-color and clip-path do not stop it.
  // font-size 0 does not hide it either: Edge then parks the blob at the
  // glass corner. A readonly field still takes keys, paste, and composition
  // input, and Edge has no caret to paint. Games use the same field.
  function setHelperReadOnly(surface, on) {
    if (surface && surface.textarea) surface.textarea.readOnly = !!on;
  }

  function syncShellCaret() {
    setHelperReadOnly(term, true);
    setHelperReadOnly(modalTerm, true);
  }

  // Highlight starts at the prefix letter: "b  Brogue".
  function selText(item) {
    return item.key + "  " + item.label;
  }

  // One width for every item. Longer than a short name when another is longer.
  function selWidth() {
    var w = selText(MANUAL_ITEM).length;
    var i;
    var n;
    for (i = 0; i < GAMES.length; i++) {
      n = selText(GAMES[i]).length;
      if (n > w) w = n;
    }
    return w;
  }

  function padSel(item) {
    var s = selText(item);
    var w = selWidth();
    while (s.length < w) s += " ";
    return s;
  }

  function logoWidth() {
    var w = 0;
    var i;
    for (i = 0; i < LOGO.length; i++) {
      if (LOGO[i].length > w) w = LOGO[i].length;
    }
    return w;
  }

  // Games fill two columns top to bottom. Manual alone in the last column.
  // Letter columns sit evenly under the logo, inside the white bar.
  function letterCol(index, count) {
    var first = MENU_INDENT;
    var last = logoWidth() - selWidth() - MENU_RIGHT_TRIM;
    if (count <= 1) return first;
    return first + Math.round((last - first) * index / (count - 1));
  }

  function menuColCount() {
    return GAME_COLS + 1;
  }

  function gameRows() {
    return Math.ceil(GAMES.length / GAME_COLS);
  }

  // Column-major game index, or -1 when that cell is empty.
  function gameIndexAt(col, row) {
    var i;
    if (col < 0 || col >= GAME_COLS || row < 0) return -1;
    i = col * gameRows() + row;
    if (i >= GAMES.length) return -1;
    return i;
  }

  function appendSpaces(line, count) {
    while (count-- > 0) line += " ";
    return line;
  }

  function appendSel(line, item, on) {
    var text = padSel(item);
    if (on) return line + "\x1b[7m" + text + "\x1b[0m";
    return line + text;
  }

  function drawMenu() {
    var i;
    var row;
    var col;
    var line;
    var cols;
    var vis;
    var idx;
    var start;
    screen = "menu";
    body.classList.remove("game-running");
    syncShellCaret();
    clearScreen();
    drawLogo();
    term.writeln("");
    cols = menuColCount();
    // Two rows: 2048/Brogue, then NetHack/Tetris. Manual sits on the first
    // row of the last column.
    for (row = 0; row < gameRows(); row++) {
      line = "";
      vis = 0;
      for (col = 0; col < GAME_COLS; col++) {
        idx = gameIndexAt(col, row);
        if (idx < 0) continue;
        start = letterCol(col, cols);
        line = appendSpaces(line, start - vis);
        line = appendSel(line, GAMES[idx], selected === idx);
        vis = start + selWidth();
      }
      if (row === 0) {
        start = letterCol(cols - 1, cols);
        line = appendSpaces(line, start - vis);
        line = appendSel(line, MANUAL_ITEM, selected === GAMES.length);
      }
      term.writeln(line);
    }
    for (i = 0; i < MENU_HINTS.length; i++) {
      term.writeln(MENU_HINTS[i]);
    }
  }

  // Markdown the manual pages actually use: headings, lists, links, ticks.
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

  function mdToLines(md, width) {
    var raw = String(md).replace(/\r\n/g, "\n").split("\n");
    var lines = [];
    var i;
    var wrapped;
    var j;
    var w = width || 78;
    for (i = 0; i < raw.length; i++) {
      wrapped = wrapLine(plainMd(raw[i]), w);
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
    body.classList.remove("game-running");
    syncShellCaret();
    clearScreen();
    drawTabs();
    term.writeln("");
    writeLines(lines);
    term.writeln("");
    term.writeln("  arrows               move");
    // Row 0 tabs, row 1 blank, body, blank, arrows, then the leave hint.
    leaveRow = 4 + lines.length;
    term.writeln("  Esc                  leave");
  }

  function drawManual() {
    var id = PAGES[page].id;
    var gen = ++loadGen;
    screen = "manual";
    // Help is the approved copy in this file, not a docs/md/ page.
    if (id === "help") {
      drawManualBody(HELP);
      return;
    }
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

  function openManual(at) {
    page = typeof at === "number" ? at : 0;
    drawManual();
  }

  function movePage(delta) {
    page = (page + delta + PAGES.length) % PAGES.length;
    drawManual();
  }

  function move(delta) {
    selected = (selected + delta + MENU_ITEMS) % MENU_ITEMS;
    drawMenu();
  }

  // Arrows, plus hjkl so a phone can move the list without arrow keys.
  // h/k match left/up. j/l match down/right. Same keys NetHack and Brogue use.
  function isBack(data) {
    return data === "h" || data === "H" || data === "k" || data === "K" ||
      data === "\x1b[A" || data === "\x1bOA" || data === "\x1b[D" || data === "\x1bOD";
  }

  function isForward(data) {
    return data === "j" || data === "J" || data === "l" || data === "L" ||
      data === "\x1b[B" || data === "\x1bOB" || data === "\x1b[C" || data === "\x1bOC";
  }

  // Enter opens the highlighted entry. 2, b, n, and t stay shortcuts that start a game.
  function activate() {
    if (selected === GAMES.length) {
      openManual(0);
      return;
    }
    startGame();
  }

  function onMenu(data) {
    if (data === "?") {
      openManual(0);
      return;
    }
    if (data === "m" || data === "M") {
      openManual(0);
      return;
    }
    if (gameIndex(data) >= 0) {
      selected = gameIndex(data);
      startGame();
      return;
    }
    if (isBack(data)) {
      move(-1);
      return;
    }
    if (isForward(data)) {
      move(1);
      return;
    }
    if (data === "\r") activate();
  }

  function gameIndex(key) {
    var i;
    var k = String(key).toLowerCase();
    for (i = 0; i < GAMES.length; i++) {
      if (GAMES[i].key === k) return i;
    }
    return -1;
  }

  function startGame() {
    // The manual is not a game. Enter on that column never lands here.
    var game = GAMES[selected];
    if (!game || (game.id !== "nethack" && game.id !== "tetris" && game.id !== "brogue" && game.id !== "2048")) return;
    screen = "game";
    // Games keep the default font raster. Shell screens use grayscale AA via CSS.
    body.classList.add("game-running");
    syncShellCaret();
    clearScreen();
    term.write("\x1b[?25h");
    term.writeln("  Starting " + game.label + "…");
    var opts;
    if (game.id === "2048") {
      opts = {
        term: term,
        script: "vendor/2048/2048.js",
        factory: "create2048",
        base: "vendor/2048/",
        // 4x4 board with score and hints. 40x24 fits, same as Tetris.
        cols: 40,
        rows: 24,
        idbMount: "/2048-idb",
        playDir: "/2048",
        args: []
      };
    } else if (game.id === "nethack") {
      opts = {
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
      };
    } else if (game.id === "tetris") {
      opts = {
        term: term,
        script: "vendor/tetris/tetris.js",
        factory: "createTetris",
        base: "vendor/tetris/",
        // Board is 22x10 cells at 2 cols each, plus next/hold/score. 40x24 fits.
        cols: 40,
        rows: 24,
        idbMount: "/tetris-idb",
        playDir: "/tetris",
        args: []
      };
    } else {
      opts = {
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
    }
    var pending = window.ctrlDiePty.startGame(opts);
    // pty.js resizes to the game grid after this returns. layout() here
    // fits the "Starting…" line; term.onResize refits the grid in the
    // same case when the game cols×rows land.
    layout();
    pending.then(function () {
      // Home can land while this then() is queued. drawMenu is still right.
      // drawMenu restores the 80×32 landing before the shared fit.
      // Settings stays open if Clear stopped the game, so the player sees the result.
      if (modalKind !== "settings") closeModal();
      term.resize(80, 32);
      drawMenu();
      layout();
    }, function (err) {
      if (modalKind !== "settings") closeModal();
      term.resize(80, 32);
      clearScreen();
      term.writeln("  Could not start the game.");
      if (err && err.message) term.writeln("  " + err.message);
      term.writeln("  Esc returns to the menu.");
      screen = "game-error";
      body.classList.remove("game-running");
      syncShellCaret();
      layout();
    });
  }

  // Bezel home. From a game this stops the WASM session and the startGame
  // then() redraws the landing menu. The manual also returns here.
  function goHome() {
    closeModal();
    if (screen === "game") {
      if (window.ctrlDiePty && window.ctrlDiePty.stopGame) window.ctrlDiePty.stopGame();
      return;
    }
    if (screen === "manual") loadGen++;
    drawMenu();
    layout();
  }

  function onManual(data) {
    if (data === "\x1b" || data === "q" || data === "Q") {
      loadGen++;
      drawMenu();
      return;
    }
    if (data === "?") {
      page = 0;
      drawManual();
      return;
    }
    if (isBack(data)) {
      movePage(-1);
      return;
    }
    if (isForward(data)) {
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
    // Modal keys arrive on the overlay terminal. Ignore the play terminal.
    if (window.ctrlDieModalOpen) return;
    if (screen === "game") return;
    if (screen === "game-error") {
      if (data === "\x1b" || data === "q" || data === "Q") drawMenu();
      return;
    }
    if (screen === "manual") onManual(data);
    else onMenu(data);
  }

  // Logo, then one blank line, then the menu rows. Same layout drawMenu writes.
  function menuRow0() {
    return LOGO.length + 1;
  }

  // Map a pointer to a terminal cell. getBoundingClientRect already includes
  // the landing scale transform, so this stays right after a phone fit.
  function cellFromEvent(ev) {
    var screenEl = host.querySelector(".xterm-screen");
    var rect;
    var x;
    var y;
    if (!screenEl) return null;
    rect = screenEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    x = ev.clientX - rect.left;
    y = ev.clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;
    return {
      col: Math.floor(x / (rect.width / term.cols)),
      row: Math.floor(y / (rect.height / term.rows))
    };
  }

  function menuIndexFromEvent(ev) {
    var cell = cellFromEvent(ev);
    var row;
    var col;
    var cols;
    var start;
    var w;
    var idx;
    if (!cell) return -1;
    row = cell.row - menuRow0();
    cols = menuColCount();
    w = selWidth();
    if (row < 0 || row >= gameRows()) return -1;
    // Manual is the last column on the first row. Same bar width as a game.
    start = letterCol(cols - 1, cols);
    if (row === 0 && cell.col >= start && cell.col < start + w) return GAMES.length;
    for (col = 0; col < GAME_COLS; col++) {
      start = letterCol(col, cols);
      if (cell.col >= start && cell.col < start + w) {
        idx = gameIndexAt(col, row);
        return idx;
      }
    }
    return -1;
  }

  // Tab spans on row 0. drawTabs writes a leading space, then "  Title ".
  function tabFromEvent(ev) {
    var cell = cellFromEvent(ev);
    var col;
    var i;
    var start;
    var end;
    if (!cell || cell.row !== 0) return -1;
    col = cell.col;
    start = 1;
    for (i = 0; i < PAGES.length; i++) {
      end = start + PAGES[i].title.length + 3;
      if (col >= start && col < end) return i;
      start = end;
    }
    return -1;
  }

  // Landing mouse. A running game owns the pointer through xterm tracking.
  function onMenuPointer(ev, open) {
    var i;
    if (screen === "manual") {
      i = tabFromEvent(ev);
      if (i >= 0 && i !== page) {
        page = i;
        drawManual();
      } else if (open) {
        var cell = cellFromEvent(ev);
        // Click the leave hint to leave, same as Esc. q still leaves too.
        if (cell && cell.row === leaveRow) {
          loadGen++;
          drawMenu();
        }
      }
      return;
    }
    if (screen !== "menu") return;
    i = menuIndexFromEvent(ev);
    if (i < 0) return;
    if (selected !== i) {
      selected = i;
      drawMenu();
    }
    // Click selects and opens, the same outcome as moving there and Enter.
    if (open) activate();
  }

  var host = document.getElementById("terminal");
  var body = document.body;
  var modalHost = document.getElementById("modal");
  var modalInner = document.getElementById("modal-term");
  var helpBtn = document.querySelector('[data-crt="help"]');
  var settingsBtn = document.querySelector('[data-crt="settings"]');
  term.open(host);
  syncShellCaret();

  // Overlay terminal for Help and Settings. Same xterm.js path as the landing.
  var modalTerm = null;
  var modalKind = ""; // "help" or "settings"
  var modalPage = 0;
  var modalLoadGen = 0;
  var settingsSel = 0; // 0 Teal, 1 Amber, 2 Green, 3 clear saves
  var confirmClear = false;
  var confirmSel = 1; // 0 yes, 1 no. Default no so a stray Enter does not wipe.
  var clearNote = "";
  var THEME_IDS = ["teal", "amber", "green"];
  var THEME_LABELS = ["Teal", "Amber", "Green"];
  var BOX_W = 76;
  var BOX_LEFT = 2;
  // 256-color tint so Help and Settings read as a layer over the screen.
  // 234 is #1c1c1c, a step up from the #0c0c0c glass. 252 is the text.
  var MODAL_BG = 234;
  var MODAL_FG = 252;
  var MODAL_BG_CSS = "#1c1c1c";
  var MODAL_FG_CSS = "#d0d0d0";
  window.ctrlDieModalOpen = false;

  function modalInk() {
    return "\x1b[0m\x1b[48;5;" + MODAL_BG + "m\x1b[38;5;" + MODAL_FG + "m";
  }

  function padRight(text, width) {
    var s = String(text);
    if (s.length > width) s = s.slice(0, width);
    while (s.length < width) s += " ";
    return s;
  }

  function boxTop(title) {
    var inner = BOX_W - 2;
    var label = " " + title + " ";
    var left = 2;
    var rest = inner - left - label.length;
    if (rest < 0) rest = 0;
    return "╔" + "═".repeat(left) + label + "═".repeat(rest) + "╗";
  }

  function boxBot() {
    return "╚" + "═".repeat(BOX_W - 2) + "╝";
  }

  function modalClear() {
    modalTerm.write(modalInk() + "\x1b[2J\x1b[H\x1b[?25l");
  }

  function visibleLen(text) {
    return String(text).replace(/\x1b\[[0-9;]*m/g, "").length;
  }

  function padVisible(text, width) {
    var s = String(text);
    var n = visibleLen(s);
    if (n > width) {
      // Keep SGR rows short by slicing the visible copy. Rare for this UI.
      s = s.replace(/\x1b\[[0-9;]*m/g, "").slice(0, width);
      n = s.length;
    }
    while (n < width) {
      s += " ";
      n++;
    }
    return s;
  }

  function modalWriteBox(title, rows) {
    var i;
    var topPad = 1;
    modalClear();
    for (i = 0; i < topPad; i++) modalTerm.writeln("");
    modalTerm.writeln(modalInk() + padRight("", BOX_LEFT) + boxTop(title));
    for (i = 0; i < rows.length; i++) {
      modalTerm.writeln(modalInk() + padRight("", BOX_LEFT) + "║" + padVisible(rows[i], BOX_W - 2) + "║");
    }
    modalTerm.writeln(modalInk() + padRight("", BOX_LEFT) + boxBot());
  }

  function helpTabLine() {
    var i;
    var title;
    var out = "";
    for (i = 0; i < PAGES.length; i++) {
      title = PAGES[i].title;
      if (i === modalPage) out += "\x1b[7m " + title + " \x1b[27m";
      else out += " " + title + " ";
    }
    return out;
  }

  function drawHelpModal(lines) {
    var rows = [];
    var i;
    var inner = BOX_W - 2;
    var maxBody = 24;
    rows.push(helpTabLine());
    rows.push("");
    for (i = 0; i < lines.length && i < maxBody; i++) {
      rows.push(padRight(lines[i], inner));
    }
    while (rows.length < maxBody + 2) rows.push("");
    rows.push("  arrows  move tabs     Esc  close");
    modalWriteBox("Help", rows);
  }

  function loadHelpModal() {
    var id = PAGES[modalPage].id;
    var gen = ++modalLoadGen;
    if (id === "help") {
      drawHelpModal(HELP);
      return;
    }
    if (mdCache[id]) {
      drawHelpModal(mdToLines(mdCache[id], 72));
      return;
    }
    drawHelpModal(["  Loading…"]);
    fetch("md/" + id + ".md", { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error(String(res.status));
        return res.text();
      })
      .then(function (md) {
        mdCache[id] = md;
        if (gen !== modalLoadGen || modalKind !== "help") return;
        drawHelpModal(mdToLines(md, 72));
      })
      .catch(function () {
        if (gen !== modalLoadGen || modalKind !== "help") return;
        drawHelpModal(["  Could not load this page."]);
      });
  }

  function currentThemeIndex() {
    var name = window.ctrlDieCrt && window.ctrlDieCrt.theme ? window.ctrlDieCrt.theme() : "teal";
    var i = THEME_IDS.indexOf(name);
    return i < 0 ? 0 : i;
  }

  function drawSettingsModal() {
    var rows = [];
    var i;
    var mark;
    var label;
    rows.push("  VFX theme");
    for (i = 0; i < THEME_LABELS.length; i++) {
      mark = settingsSel === i ? ">" : " ";
      label = "  " + mark + " " + THEME_LABELS[i];
      if (i === currentThemeIndex()) label += "  (current)";
      if (settingsSel === i) rows.push("\x1b[7m" + label + "\x1b[27m");
      else rows.push(label);
    }
    rows.push("");
    rows.push("  Saved games");
    mark = settingsSel === 3 ? ">" : " ";
    label = "  " + mark + " Clear saved games";
    if (settingsSel === 3) rows.push("\x1b[7m" + label + "\x1b[27m");
    else rows.push(label);
    rows.push("");
    if (confirmClear) {
      rows.push("  Wipe all saved games in this browser?");
      rows.push(confirmSel === 0 ? "  \x1b[7m Yes \x1b[27m    No" : "   Yes    \x1b[7m No \x1b[27m");
      rows.push("  Enter confirms. Esc keeps the saves.");
    } else if (clearNote) {
      rows.push("  " + clearNote);
    } else {
      rows.push("  Clearing asks before it wipes IndexedDB saves.");
    }
    while (rows.length < 16) rows.push("");
    rows.push("  arrows  move     Enter  choose     Esc  close");
    modalWriteBox("Settings", rows);
  }

  function ensureModalTerm() {
    if (modalTerm) return;
    modalTerm = new Terminal({
      cols: 80,
      rows: 32,
      convertEol: true,
      cursorBlink: false,
      fontFamily: "ui-monospace, Consolas, monospace",
      fontSize: BASE_FONT,
      theme: { background: MODAL_BG_CSS, foreground: MODAL_FG_CSS }
    });
    modalTerm.open(modalInner);
    modalTerm.onData(onModalData);
    syncShellCaret();
  }

  function fitModal() {
    var screenEl;
    var xterm;
    var natW;
    var natH;
    var sx;
    var sy;
    var scale;
    var left;
    var top;
    if (!modalTerm || !modalHost || modalHost.hidden) return;
    screenEl = modalInner.querySelector(".xterm-screen");
    xterm = modalInner.querySelector(".xterm");
    if (!screenEl || !xterm || !modalInner.clientWidth || !modalInner.clientHeight) return;
    xterm.style.transform = "";
    xterm.style.width = "";
    xterm.style.height = "";
    modalTerm.options.fontSize = BASE_FONT;
    natW = screenEl.clientWidth;
    natH = screenEl.clientHeight;
    if (!natW || !natH) return;
    sx = modalInner.clientWidth / natW;
    sy = modalInner.clientHeight / natH;
    // Shrink only when the grid does not fit. A grid that fits stays at
    // the left of the glass, like a terminal. Scale still centers.
    scale = Math.min(1, sx, sy);
    left = scale < 1 ? (modalInner.clientWidth - natW * scale) / 2 : 0;
    top = scale < 1 ? (modalInner.clientHeight - natH * scale) / 2 : 0;
    xterm.style.width = natW + "px";
    xterm.style.height = natH + "px";
    xterm.style.transformOrigin = "0 0";
    xterm.style.transform = "translate(" + left + "px," + top + "px) scale(" + scale + ")";
  }

  function showModal() {
    window.ctrlDieModalOpen = true;
    modalHost.hidden = false;
    ensureModalTerm();
    fitModal();
    // First show can measure before the overlay has a size.
    requestAnimationFrame(fitModal);
    modalTerm.focus();
    if (window.ctrlDieHarness) window.ctrlDieHarness.attach(modalTerm);
  }

  function closeModal() {
    if (!window.ctrlDieModalOpen && (!modalHost || modalHost.hidden)) return;
    modalKind = "";
    confirmClear = false;
    modalLoadGen++;
    window.ctrlDieModalOpen = false;
    if (modalHost) modalHost.hidden = true;
    if (window.ctrlDieHarness) window.ctrlDieHarness.attach(term);
    term.focus();
  }

  function openHelpModal() {
    // Second Help click closes. Settings still switches to Help.
    if (window.ctrlDieModalOpen && modalKind === "help") {
      closeModal();
      return;
    }
    modalKind = "help";
    modalPage = 0;
    showModal();
    loadHelpModal();
  }

  function openSettingsModal() {
    // Second Settings click closes. Help still switches to Settings.
    if (window.ctrlDieModalOpen && modalKind === "settings") {
      closeModal();
      return;
    }
    modalKind = "settings";
    confirmClear = false;
    confirmSel = 1;
    clearNote = "";
    settingsSel = currentThemeIndex();
    showModal();
    drawSettingsModal();
  }

  function applyThemeIndex(i) {
    if (!window.ctrlDieCrt || !window.ctrlDieCrt.setTheme) return;
    window.ctrlDieCrt.setTheme(THEME_IDS[i]);
  }

  function askClear() {
    confirmClear = true;
    confirmSel = 1;
    clearNote = "";
    drawSettingsModal();
  }

  function runClear() {
    confirmClear = false;
    clearNote = "Clearing…";
    drawSettingsModal();
    if (!window.ctrlDiePty || !window.ctrlDiePty.clearSaves) {
      clearNote = "Could not clear saves.";
      drawSettingsModal();
      return;
    }
    window.ctrlDiePty.clearSaves().then(function () {
      if (modalKind !== "settings") return;
      clearNote = "Saved games cleared.";
      drawSettingsModal();
    }, function () {
      if (modalKind !== "settings") return;
      clearNote = "Could not clear saves.";
      drawSettingsModal();
    });
  }

  function onHelpModal(data) {
    if (data === "\x1b" || data === "q" || data === "Q") {
      closeModal();
      return;
    }
    if (data === "?") {
      modalPage = 0;
      loadHelpModal();
      return;
    }
    if (isBack(data)) {
      modalPage = (modalPage - 1 + PAGES.length) % PAGES.length;
      loadHelpModal();
      return;
    }
    if (isForward(data)) {
      modalPage = (modalPage + 1) % PAGES.length;
      loadHelpModal();
    }
  }

  function onSettingsModal(data) {
    if (confirmClear) {
      if (data === "\x1b" || data === "q" || data === "Q" || data === "n" || data === "N") {
        confirmClear = false;
        drawSettingsModal();
        return;
      }
      if (data === "y" || data === "Y") {
        runClear();
        return;
      }
      if (isBack(data) || isForward(data)) {
        confirmSel = confirmSel === 0 ? 1 : 0;
        drawSettingsModal();
        return;
      }
      if (data === "\r") {
        if (confirmSel === 0) runClear();
        else {
          confirmClear = false;
          drawSettingsModal();
        }
      }
      return;
    }
    if (data === "\x1b" || data === "q" || data === "Q") {
      closeModal();
      return;
    }
    if (isBack(data)) {
      settingsSel = (settingsSel + 3) % 4;
      drawSettingsModal();
      return;
    }
    if (isForward(data)) {
      settingsSel = (settingsSel + 1) % 4;
      drawSettingsModal();
      return;
    }
    if (data === "\r") {
      if (settingsSel < 3) {
        applyThemeIndex(settingsSel);
        drawSettingsModal();
      } else askClear();
    }
  }

  function onModalData(data) {
    var i;
    if (!window.ctrlDieModalOpen) return;
    if (data.length > 1 && data.charCodeAt(0) !== 0x1b) {
      for (i = 0; i < data.length; i++) onModalData(data.charAt(i));
      return;
    }
    if (modalKind === "help") onHelpModal(data);
    else if (modalKind === "settings") onSettingsModal(data);
  }

  function modalCell(ev) {
    var screenEl = modalInner.querySelector(".xterm-screen");
    var rect;
    var x;
    var y;
    if (!screenEl || !modalTerm) return null;
    rect = screenEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    x = ev.clientX - rect.left;
    y = ev.clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;
    return {
      col: Math.floor(x / (rect.width / modalTerm.cols)),
      row: Math.floor(y / (rect.height / modalTerm.rows))
    };
  }

  function onModalPointer(ev, open) {
    var cell = modalCell(ev);
    var col;
    var i;
    var start;
    var end;
    if (!cell || !open) return;
    // Box starts at row 1, col BOX_LEFT. Inner content starts at row 2.
    if (modalKind === "help" && cell.row === 2) {
      col = cell.col - BOX_LEFT - 1;
      start = 0;
      for (i = 0; i < PAGES.length; i++) {
        end = start + PAGES[i].title.length + 2;
        if (col >= start && col < end) {
          modalPage = i;
          loadHelpModal();
          return;
        }
        start = end;
      }
    }
    if (modalKind === "settings") {
      if (confirmClear && cell.row === 11) {
        if (cell.col < 40) runClear();
        else {
          confirmClear = false;
          drawSettingsModal();
        }
        return;
      }
      // Theme rows 3-5, clear row 8, matching drawSettingsModal.
      if (cell.row >= 3 && cell.row <= 5) {
        settingsSel = cell.row - 3;
        applyThemeIndex(settingsSel);
        drawSettingsModal();
        return;
      }
      if (cell.row === 8) {
        settingsSel = 3;
        askClear();
      }
    }
  }

  // Phone keyboard: layout viewport stays tall while the keyboard covers
  // the bottom. Size the CRT to the visual viewport so the play area
  // stays above the keys. Android may already resize via the viewport meta.
  function pinViewport() {
    var vv = window.visualViewport;
    var top = 0;
    var left = 0;
    var width = window.innerWidth;
    var height = window.innerHeight;
    if (vv) {
      top = vv.offsetTop;
      left = vv.offsetLeft;
      width = vv.width;
      height = vv.height;
    }
    body.style.top = top + "px";
    body.style.left = left + "px";
    body.style.width = width + "px";
    body.style.height = height + "px";
    // iOS can nudge the layout when the hidden input focuses. Snap back.
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
  }

  // Landing, 2048, NetHack, Brogue, and Tetris share one fit. Measure the current grid
  // at the desktop font, then apply one scale so the whole grid stays in
  // the glass and the glyphs keep their shape. A game keeps its own
  // cols×rows. The shorter glass above the keyboard uses the same fit.
  function clearGridScale() {
    var xterm = host.querySelector(".xterm");
    body.classList.remove("landing-fit");
    if (!xterm) return;
    xterm.style.transform = "";
    xterm.style.width = "";
    xterm.style.height = "";
  }

  function fitTerminal() {
    var screenEl = host.querySelector(".xterm-screen");
    var xterm = host.querySelector(".xterm");
    if (!screenEl || !xterm || !host.clientWidth || !host.clientHeight) return;
    // Measure the unscaled grid. A leftover scale would skew the box.
    clearGridScale();
    term.options.fontSize = BASE_FONT;
    if (screen !== "game" && (term.cols !== 80 || term.rows !== 32)) term.resize(80, 32);
    var natW = screenEl.clientWidth;
    var natH = screenEl.clientHeight;
    if (!natW || !natH) return;

    var sx = host.clientWidth / natW;
    var sy = host.clientHeight / natH;
    host.scrollLeft = 0;
    host.scrollTop = 0;
    // The grid already fits. Do not grow it. Leave it at the left of
    // the glass with the normal terminal padding.
    if (sx >= 1 && sy >= 1) return;
    // One scale for width and height. Center the fitted grid in the glass.
    var scale = Math.min(sx, sy);
    var left = (host.clientWidth - natW * scale) / 2;
    var top = (host.clientHeight - natH * scale) / 2;
    body.classList.add("landing-fit");
    xterm.style.width = natW + "px";
    xterm.style.height = natH + "px";
    xterm.style.transform = "translate(" + left + "px," + top + "px) scale(" + scale + ")";
  }

  // Desktop CRT stays one width: Brogue's 100 columns at font 15.
  // Landing, manual, Help, Settings, 2048, NetHack, Brogue, and Tetris share that case.
  // Phone CSS already fills the visual viewport.
  var CASE_COLS = 100;
  function fitMonitor() {
    var glass = document.querySelector(".crt-screen");
    var monitor = document.querySelector(".crt-monitor");
    var xtermScreen = host.querySelector(".xterm-screen");
    if (!glass || !monitor) return;
    if (window.matchMedia("(max-width: 720px)").matches) {
      body.style.removeProperty("--crt-monitor-w");
      return;
    }
    if (!xtermScreen || !xtermScreen.clientWidth || !term.cols) return;
    // Measure the unscaled grid. A leftover scale would skew the box.
    clearGridScale();
    term.options.fontSize = BASE_FONT;
    var natW = xtermScreen.clientWidth;
    if (!natW) return;
    // Same cell width on every page. Size the case to 100 columns.
    var needW = natW * CASE_COLS / term.cols;
    var glassStyle = window.getComputedStyle(glass);
    var monStyle = window.getComputedStyle(monitor);
    var chrome =
      parseFloat(glassStyle.paddingLeft) + parseFloat(glassStyle.paddingRight) +
      parseFloat(monStyle.paddingLeft) + parseFloat(monStyle.paddingRight);
    // box-shadow rings sit outside the case: 3px rim plus a little air.
    var w = Math.ceil(needW + chrome + 18);
    var room = body.clientWidth;
    if (!room || w >= room - 20) body.style.setProperty("--crt-monitor-w", "100%");
    else body.style.setProperty("--crt-monitor-w", w + "px");
  }

  var fitting = false;
  var layoutAgain = false;
  function layout() {
    // A keyboard resize can land while this fit is measuring. Run once more
    // so the last visual viewport wins.
    if (fitting) {
      layoutAgain = true;
      return;
    }
    fitting = true;
    try {
      pinViewport();
      fitMonitor();
      fitTerminal();
      fitModal();
    } finally {
      fitting = false;
    }
    if (layoutAgain) {
      layoutAgain = false;
      layout();
    }
  }

  layout();
  // Game start resizes cols×rows after the host size is already set.
  // Refit the grid. The desktop case width stays the Brogue width.
  term.onResize(function () {
    layout();
  });
  window.addEventListener("resize", layout);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", layout);
    window.visualViewport.addEventListener("scroll", layout);
  }
  if (window.ResizeObserver) {
    new ResizeObserver(layout).observe(host);
    if (modalInner) new ResizeObserver(fitModal).observe(modalInner);
  }
  // First open can measure before the glass has a size. Fit again after paint.
  requestAnimationFrame(layout);
  // A click on the bezel would otherwise leave keys dead.
  document.body.addEventListener("click", function () {
    if (window.ctrlDieModalOpen && modalTerm) modalTerm.focus();
    else term.focus();
  });
  if (helpBtn) helpBtn.addEventListener("click", openHelpModal);
  if (settingsBtn) settingsBtn.addEventListener("click", openSettingsModal);
  if (modalHost) {
    modalHost.addEventListener("click", function (ev) {
      onModalPointer(ev, true);
    });
  }
  // Hover highlights the menu entry under the pointer. Click opens that entry.
  // Manual tab hover/click uses the same pointer path. A game click is not stolen.
  host.addEventListener("mousemove", function (ev) {
    onMenuPointer(ev, false);
  });
  host.addEventListener("click", function (ev) {
    onMenuPointer(ev, true);
  });
  // Focusing on load pops the phone keyboard and hides the play area.
  // A tap still focuses through the click handler above.
  if (!window.matchMedia("(pointer: coarse)").matches) term.focus();
  term.onData(handle);
  drawMenu();

  window.ctrlDieTerm = term;
  window.ctrlDieHome = goHome;
  if (window.ctrlDieHarness) window.ctrlDieHarness.attach(term);
})();
