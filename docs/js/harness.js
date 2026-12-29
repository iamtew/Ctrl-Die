(function () {
  // Clanker test harness. Not a player surface.
  // Open the landing with ?harness, then call window.ctrlDieHarness.
  // type() feeds keys the same way a Meat Bag would. read() returns the
  // xterm buffer as plain text.

  var params = new URLSearchParams(location.search);
  if (!params.has("harness")) return;

  var term = null;

  // Named keys a Clanker can pass to type() or key(). Printable text is sent as-is.
  var KEYS = {
    Enter: "\r",
    Escape: "\x1b",
    Esc: "\x1b",
    ArrowUp: "\x1b[A",
    ArrowDown: "\x1b[B",
    ArrowRight: "\x1b[C",
    ArrowLeft: "\x1b[D",
    Tab: "\t",
    Backspace: "\x7f",
  };

  function attach(next) {
    term = next || null;
  }

  function needTerm() {
    if (!term) throw new Error("harness: terminal is not attached");
    return term;
  }

  function send(data) {
    needTerm().input(data, true);
  }

  // A running ncurses game turns on application cursor keys. A Meat Bag
  // arrow then arrives as SS3, not CSI. Match that so harness arrows play.
  function namedKey(name) {
    var modes = term && term.modes;
    if (modes && modes.applicationCursorKeysMode) {
      if (name === "ArrowUp") return "\x1bOA";
      if (name === "ArrowDown") return "\x1bOB";
      if (name === "ArrowRight") return "\x1bOC";
      if (name === "ArrowLeft") return "\x1bOD";
    }
    return KEYS[name];
  }

  function type(keys) {
    if (Array.isArray(keys)) {
      keys.forEach(type);
      return;
    }
    if (keys == null) throw new Error("harness: type() needs keys");
    var text = String(keys);
    if (Object.prototype.hasOwnProperty.call(KEYS, text)) {
      send(namedKey(text));
      return;
    }
    send(text);
  }

  function key(name) {
    if (!Object.prototype.hasOwnProperty.call(KEYS, name)) {
      throw new Error("harness: unknown key " + name);
    }
    send(namedKey(name));
  }

  function read() {
    var active = needTerm().buffer.active;
    var lines = [];
    var i;
    var line;
    for (i = 0; i < active.length; i++) {
      line = active.getLine(i);
      // Use the line immediately. xterm reuses line objects on the next write.
      lines.push(line ? line.translateToString(true) : "");
    }
    while (lines.length && lines[lines.length - 1] === "") lines.pop();
    return lines.join("\n");
  }

  function ready() {
    return !!term;
  }

  // Click a bezel control: home, help, settings, vfx, or degauss. Not a player surface.
  function press(name) {
    var btn = document.querySelector('[data-crt="' + name + '"]');
    if (!btn) throw new Error("harness: no control " + name);
    btn.click();
  }

  // xterm parses writes asynchronously. Call flush() before read() after type().
  // PTY bytes are batched until the current turn ends, so wait one tick first.
  function flush() {
    var active = needTerm();
    return new Promise(function (resolve) {
      setTimeout(function () {
        active.write("", resolve);
      }, 0);
    });
  }

  window.ctrlDieHarness = {
    attach: attach,
    type: type,
    key: key,
    read: read,
    ready: ready,
    flush: flush,
    press: press,
  };

  // Landing TUI may already have published the Terminal before this script ran.
  if (window.ctrlDieTerm) attach(window.ctrlDieTerm);
})();
