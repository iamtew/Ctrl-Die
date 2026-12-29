(function () {
  // Landing TUI. Everything the player sees is drawn through xterm.js.
  // Logo art, menu text, and help text are the approved copies in HANDOFF.md.
  // n, b, and Enter on a game row start a TTY WASM game through the PTY bridge.
  // Enter on ? help or m manual opens that screen. hjkl move like the arrows.
  // Hover highlights a menu row or a manual tab. Click opens that row or tab.
  // Click leaves help, the game-error screen, or the manual leave hint.
  // Game mouse stays in pty.js.
  // The player manual is a TUI screen. Source is docs/md/. Players skip manual.html.

  // Dice-pair mark. Left die is square 6 with six separate pips. Right die
  // is diagonal 5. Half-block pips keep each face countable. The right die
  // uses ▄█▀ / ▀█▄ corners so the outline stays smooth. Same ANSI map.
  var LOGO = [
    "               ▄▄▄▄▄▄▄▄▄▄▄▄▄▄            ▄▄▄▄▄▄▄▄▄▄▄",
    "               █▓▒░░░░░░░░▒▓█          ▄█▀▓▒░░░░░▒▓▀█▄",
    "               █▒  ▀▀  ▀▀  ▒█         █▒░ ▀▀   ▀▀ ░▒█",
    "               █▒  ▀▀  ▀▀  ▒█        █▓▒░   ▀▀   ░▒▓█",
    "               █▒  ▀▀  ▀▀  ▒█         █▒░ ▀▀   ▀▀ ░▒█",
    "               █▓▒░░░░░░░░▒▓█          ▀█▄▓▒░░░░░▒▓▄█▀",
    "               ▀▀▀▀▀▀▀▀▀▀▀▀▀▀            ▀▀▀▀▀▀▀▀▀▀▀",
    "                ░▒▒▒▒▒▒▒▒▒▒░              ░▒▒▒▒▒▒▒▒▒░",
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
    "  b  Brogue",
    "  n  NetHack",
    "  m  manual",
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
  // 0 Brogue, 1 NetHack, 2 manual, 3 help. Same order as the drawn list.
  var selected = 0;
  var MENU_ITEMS = 4;
  var page = 0; // index into PAGES while the manual is open
  var mdCache = {};
  var loadGen = 0; // drop a fetch that finishes after the player left
  var helpBack = "menu"; // where Esc or q on help returns
  var hoverTab = -1; // tab under the pointer, or -1 when none
  var manualLeaveRow = -1; // buffer row of the manual "Esc or q leave" hint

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
  // A game can leave VT200 mouse tracking on. Turn it off so landing clicks
  // stay DOM events and do not arrive as PTY mouse reports.
  function clearScreen() {
    term.write("\x1b[0m\x1b[2J\x1b[3J\x1b[H\x1b[?25l\x1b[?1000l\x1b[?1002l\x1b[?1003l\x1b[?1006l");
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
      // Reverse the chosen list row. MENU[0..3] are b, n, m, and ? help.
      // The key-hint lines are not selectable. Logo + menu is 32 rows.
      if (selected === i && i < 4) {
        term.writeln("\x1b[7m" + line + "\x1b[0m");
      } else {
        term.writeln(line);
      }
    }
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
      // Reverse the open page. Underline the tab under the pointer.
      if (i === page) out += " \x1b[7m " + title + " \x1b[0m";
      else if (i === hoverTab) out += "  \x1b[4m" + title + "\x1b[0m ";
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
    // Tabs on row 0, blank, body, blank, arrows hint, then the leave hint.
    manualLeaveRow = lines.length + 4;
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
    hoverTab = -1;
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

  // Enter opens the highlighted row. n and b stay shortcuts that start a game.
  function activate() {
    if (selected === 2) {
      openManual();
      return;
    }
    if (selected === 3) {
      helpBack = "menu";
      drawHelp();
      return;
    }
    startGame();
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
      selected = 1;
      startGame();
      return;
    }
    if (data === "b" || data === "B") {
      selected = 0;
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

  function startGame() {
    // Help and the manual are not games. Enter on those rows never lands here.
    if (selected !== 0 && selected !== 1) return;
    var game = selected === 0 ? "brogue" : "nethack";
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
      // Home can land while this then() is queued. drawMenu is still right.
      // drawMenu restores the 80×32 landing before the shared fit.
      term.resize(80, 32);
      drawMenu();
      fitTerminal();
    }, function (err) {
      term.resize(80, 32);
      clearScreen();
      term.writeln("  Could not start the game.");
      if (err && err.message) term.writeln("  " + err.message);
      term.writeln("  Esc or q returns to the menu.");
      screen = "game-error";
      fitTerminal();
    });
  }

  // Bezel home. From a game this stops the WASM session and the startGame
  // then() redraws the landing menu. Help and the manual also return here.
  function goHome() {
    if (screen === "game") {
      if (window.ctrlDiePty && window.ctrlDiePty.stopGame) window.ctrlDiePty.stopGame();
      return;
    }
    if (screen === "manual") {
      loadGen++;
      hoverTab = -1;
    }
    drawMenu();
    fitTerminal();
  }

  // Esc, q, or a click on help. From the manual, return there.
  function leaveHelp() {
    if (helpBack === "manual") drawManual();
    else drawMenu();
  }

  function leaveManual() {
    loadGen++;
    hoverTab = -1;
    drawMenu();
  }

  function onHelp(data) {
    if (data === "\x1b" || data === "q" || data === "Q") leaveHelp();
  }

  function onManual(data) {
    if (data === "\x1b" || data === "q" || data === "Q") {
      leaveManual();
      return;
    }
    if (data === "?") {
      helpBack = "manual";
      drawHelp();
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
    if (screen === "game") return;
    if (screen === "game-error") {
      if (data === "\x1b" || data === "q" || data === "Q") drawMenu();
      return;
    }
    if (screen === "help") onHelp(data);
    else if (screen === "manual") onManual(data);
    else onMenu(data);
  }

  // Logo, then one blank line, then the four menu rows. Same layout drawMenu writes.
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
    var i;
    if (!cell) return -1;
    i = cell.row - menuRow0();
    if (i < 0 || i >= MENU_ITEMS) return -1;
    return i;
  }

  // Tab columns follow drawTabs: one leading space, then " title " plus a gap.
  function tabIndexFromCell(cell) {
    var start = 1;
    var i;
    var width;
    if (cell.row !== 0) return -1;
    for (i = 0; i < PAGES.length; i++) {
      width = PAGES[i].title.length + 3;
      if (cell.col >= start && cell.col < start + width) return i;
      start += width;
    }
    return -1;
  }

  // Redraw only the tab row. A full drawManual would bump loadGen and drop a fetch.
  function redrawTabs() {
    term.write("\x1b[H");
    drawTabs();
  }

  // Landing mouse only. A running game owns the pointer through xterm tracking.
  function onMenuPointer(ev, open) {
    var i;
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

  function onManualPointer(ev, open) {
    var cell = cellFromEvent(ev);
    var i = cell ? tabIndexFromCell(cell) : -1;
    if (!open) {
      if (hoverTab !== i) {
        hoverTab = i;
        redrawTabs();
      }
      return;
    }
    // Click a tab to open that page, the same as moving there with arrows.
    if (i >= 0) {
      hoverTab = i;
      if (page !== i) {
        page = i;
        drawManual();
      }
      return;
    }
    // Click the leave hint, the same as Esc or q.
    if (cell && cell.row === manualLeaveRow) leaveManual();
  }

  // TUI mouse. A running game owns the pointer; these paths stay off that screen.
  function onTuiPointer(ev, open) {
    if (screen === "game") return;
    if (screen === "menu") {
      onMenuPointer(ev, open);
      return;
    }
    if (screen === "manual") {
      onManualPointer(ev, open);
      return;
    }
    // Help and the game-error screen: a click leaves, the same as Esc or q.
    if (!open) return;
    if (!cellFromEvent(ev)) return;
    if (screen === "help") leaveHelp();
    else if (screen === "game-error") drawMenu();
  }

  var host = document.getElementById("terminal");
  var body = document.body;
  term.open(host);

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

  // Landing, NetHack, and Brogue share one fit. Measure the current grid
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
    // The grid already fits. Do not grow it.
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
      fitTerminal();
    } finally {
      fitting = false;
    }
    if (layoutAgain) {
      layoutAgain = false;
      layout();
    }
  }

  layout();
  window.addEventListener("resize", layout);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", layout);
    window.visualViewport.addEventListener("scroll", layout);
  }
  if (window.ResizeObserver) {
    new ResizeObserver(layout).observe(host);
  }
  // First open can measure before the glass has a size. Fit again after paint.
  requestAnimationFrame(layout);
  // A click on the bezel would otherwise leave keys dead.
  document.body.addEventListener("click", function () {
    term.focus();
  });
  // Hover highlights the row or tab under the pointer. Click opens or leaves.
  // Guarded so a running game still owns the pointer.
  host.addEventListener("mousemove", function (ev) {
    onTuiPointer(ev, false);
  });
  host.addEventListener("click", function (ev) {
    onTuiPointer(ev, true);
  });
  host.addEventListener("mouseleave", function () {
    if (screen !== "manual" || hoverTab < 0) return;
    hoverTab = -1;
    redrawTabs();
  });
  // Wheel over the manual changes pages, the same as the arrows.
  host.addEventListener("wheel", function (ev) {
    if (screen !== "manual") return;
    ev.preventDefault();
    if (ev.deltaY > 0) movePage(1);
    else if (ev.deltaY < 0) movePage(-1);
  }, { passive: false });
  // Focusing on load pops the phone keyboard and hides the play area.
  // A tap still focuses through the click handler above.
  if (!window.matchMedia("(pointer: coarse)").matches) term.focus();
  term.onData(handle);
  drawMenu();

  window.ctrlDieTerm = term;
  window.ctrlDieHome = goHome;
  if (window.ctrlDieHarness) window.ctrlDieHarness.attach(term);
})();
