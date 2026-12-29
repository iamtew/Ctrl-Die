(function () {
  // Own PTY bridge. Game TTY bytes go to xterm.js. Keys come back the same way.
  // Emscripten's default TTY talks to window.prompt and waits for a newline.
  // This replaces those ops so a raw-mode game can run in the browser.

  function Pty(term) {
    this.term = term;
    this.queue = [];
    this.waiters = [];
    this.stdinNode = null;
    this.halted = false;
    this.killed = false;
    this.haltPoll = false;
    // Brogue truecolor frames are thousands of bytes. One xterm write per
    // byte floods the parser, so the screen lags and keys look dead.
    this.out = [];
    this.outScheduled = false;
    this.rows = term.rows;
    this.cols = term.cols;
    this.termios = {
      c_iflag: 0,
      c_oflag: 0,
      c_cflag: 0,
      c_lflag: 0,
      c_cc: [3, 28, 127, 21, 4, 0, 1, 0, 17, 19, 26, 0, 18, 15, 23, 22, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    };
  }

  Pty.prototype.pushText = function (text) {
    var i;
    var code;
    if (this.halted) return;
    for (i = 0; i < text.length; i++) {
      code = text.charCodeAt(i);
      // xterm sends Enter as CR. Brogue maps CR to RETURN_KEY. NetHack
      // tty also treats CR as Enter. Leave CR alone: Brogue keyname turns
      // a bare LF into "j".
      this.queue.push(code & 255);
    }
    this.wake();
    // ncurses nodelay polls stdin. Wake a blocking poll the same way a
    // pipe wakes readers when bytes arrive.
    if (this.stdinNode && this.stdinNode.notifyListeners) {
      this.stdinNode.notifyListeners(1);
    }
  };

  // Home needs the blocked TTY read to return so main() can leave.
  Pty.prototype.halt = function () {
    this.halted = true;
    // One readable poll wakes a blocked waiter. Later polls stay quiet.
    this.haltPoll = true;
    this.queue = [];
    this.wake();
    if (this.stdinNode && this.stdinNode.notifyListeners) {
      this.stdinNode.notifyListeners(1);
    }
  };

  // Brogue nodelay treats EOF as "no key" and never leaves main(). Mark
  // killed so the next TTY read throws and the WASM session stops.
  Pty.prototype.kill = function () {
    this.killed = true;
    this.halt();
  };

  Pty.prototype.throwIfKilled = function () {
    if (!this.killed) return;
    var err = new Error("stopped");
    err.halted = true;
    throw err;
  };

  Pty.prototype.wake = function () {
    var waiters = this.waiters;
    this.waiters = [];
    waiters.forEach(function (wake) { wake(); });
  };

  // Send the bytes collected since the last flush as one xterm write.
  Pty.prototype.flushOut = function () {
    var buf;
    this.outScheduled = false;
    if (!this.out.length) return;
    buf = Uint8Array.from(this.out);
    this.out = [];
    this.term.write(buf);
  };

  Pty.prototype.queueOut = function (val) {
    var self = this;
    if (val === null || val === undefined) return;
    this.out.push(val & 255);
    // Flush after the current WASM turn so a whole printf/refresh lands
    // together, including when the game never calls fsync.
    if (!this.outScheduled) {
      this.outScheduled = true;
      queueMicrotask(function () { self.flushOut(); });
    }
  };

  Pty.prototype.bind = function (Module) {
    var self = this;
    var ops = Module.TTY.default_tty_ops;
    ops.get_char = function () {
      var state = Module.Asyncify.state;
      // Default TTY read stops when get_char returns null. Returning 0
      // would look like a NUL byte and the read loop would call again
      // while Asyncify is still unwinding.
      if (state === Module.Asyncify.State.Unwinding) return null;
      self.throwIfKilled();
      // Halted: do not sleep. 4 is EOT, which TTY reads as end of input.
      if (self.halted) return 4;
      if (state === Module.Asyncify.State.Rewinding || !self.queue.length) {
        Module.Asyncify.handleSleep(function (wakeUp) {
          self.waiters.push(wakeUp);
        });
        if (Module.Asyncify.state === Module.Asyncify.State.Unwinding) return null;
      }
      self.throwIfKilled();
      if (self.halted) return 4;
      if (!self.queue.length) return null;
      return self.queue.shift();
    };
    ops.put_char = function (tty, val) {
      self.queueOut(val);
    };
    ops.fsync = function () {
      self.flushOut();
    };
    ops.ioctl_tcgets = function () {
      return self.termios;
    };
    ops.ioctl_tcsets = function (tty, action, data) {
      self.termios = data;
      return 0;
    };
    ops.ioctl_tiocgwinsz = function () {
      return [self.rows, self.cols];
    };
    // Write keys into the buffer the syscall passed in. The default TTY
    // read uses a HEAP view that can miss bytes after Asyncify rewind.
    Module.TTY.stream_ops.read = function (stream, buffer, offset, length) {
      var n = 0;
      var state = Module.Asyncify.state;
      if (state === Module.Asyncify.State.Unwinding) return 0;
      // musl getchar uses readv with a leading zero-length iovec. That
      // must return 0 at once. Sleeping here looks like EOF to libc.
      // On rewind, Asyncify still needs handleSleep before the read returns.
      if (!length) {
        if (state === Module.Asyncify.State.Rewinding) {
          Module.Asyncify.handleSleep(function (wakeUp) {
            self.waiters.push(wakeUp);
          });
        }
        return 0;
      }
      self.throwIfKilled();
      // Home halted this PTY. Return EOF so the game can leave.
      if (self.halted) return 0;
      // ncurses nodelay and CPR set VMIN to 0. Those reads must not block.
      var vmin = self.termios.c_cc ? self.termios.c_cc[6] : 1;
      var nonblock = !!(stream.flags & 2048) || vmin === 0;
      self.stdinNode = stream.node;
      if (!self.queue.length && nonblock) return 0;
      if (state === Module.Asyncify.State.Rewinding || !self.queue.length) {
        Module.Asyncify.handleSleep(function (wakeUp) {
          self.waiters.push(wakeUp);
        });
        if (Module.Asyncify.state === Module.Asyncify.State.Unwinding) return 0;
      }
      self.throwIfKilled();
      if (self.halted) return 0;
      while (n < length && self.queue.length) {
        buffer[offset + n] = self.queue.shift();
        n++;
        // Stop at LF so a line read does not swallow the next command.
        if ((buffer[offset + n - 1] & 255) === 10) break;
      }
      if (n) {
        stream.node.atime = Date.now();
        // musl sets stdin EOF when the Asyncify unwind returns 0 bytes.
        // The rewind then delivers the keys, but the flag stays set.
        if (Module._ctrl_die_clear_stdin) Module._ctrl_die_clear_stdin();
      }
      return n;
    };
    // Emscripten TTY has no poll op. poll() then treats stdin as always
    // readable, so ncurses nodelay calls read() and blocks. Report POLLIN
    // only when a key is queued.
    Module.TTY.stream_ops.poll = function (stream) {
      self.stdinNode = stream.node;
      // poll() is Asyncify.handleAsync. A throw here rejects the sleep
      // promise and never wakes WASM, so Home would hang. Report hangup
      // and let the following read throw instead.
      if (self.killed) return 1 | 4 | 16;
      if (self.halted) {
        if (self.haltPoll) {
          self.haltPoll = false;
          return 1 | 4 | 16;
        }
        // POLLOUT alone is not a POLLIN event.
        return 4;
      }
      return self.queue.length ? (1 | 4) : 4;
    };
    // stderr shares the same screen. Games print errors there.
    Module.TTY.default_tty1_ops.put_char = ops.put_char;
    Module.TTY.default_tty1_ops.fsync = ops.fsync;
  };

  function copyTree(FS, from, to) {
    var names;
    var i;
    var src;
    var dst;
    var stat;
    try {
      names = FS.readdir(from);
    } catch (e) {
      return;
    }
    try { FS.mkdir(to); } catch (e) {}
    for (i = 0; i < names.length; i++) {
      if (names[i] === "." || names[i] === "..") continue;
      src = from + "/" + names[i];
      dst = to + "/" + names[i];
      stat = FS.stat(src);
      if (FS.isDir(stat.mode)) copyTree(FS, src, dst);
      else FS.writeFile(dst, FS.readFile(src));
    }
  }

  // Drop dest entries that the game deleted. copyTree only writes; a loaded
  // Brogue save is removed from the play dir and must not come back from IDB.
  function pruneTree(FS, from, to) {
    var names;
    var i;
    var src;
    var dst;
    var stat;
    try {
      names = FS.readdir(to);
    } catch (e) {
      return;
    }
    for (i = 0; i < names.length; i++) {
      if (names[i] === "." || names[i] === "..") continue;
      src = from + "/" + names[i];
      dst = to + "/" + names[i];
      try {
        stat = FS.stat(src);
      } catch (e) {
        try {
          stat = FS.stat(dst);
          if (FS.isDir(stat.mode)) {
            pruneTree(FS, src, dst);
            FS.rmdir(dst);
          } else {
            FS.unlink(dst);
          }
        } catch (e2) {}
        continue;
      }
      if (FS.isDir(stat.mode)) pruneTree(FS, src, dst);
    }
  }

  function syncfs(FS, populate) {
    return new Promise(function (resolve, reject) {
      FS.syncfs(populate, function (err) {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[data-ctrl-die="' + src + '"]');
      if (existing) {
        resolve();
        return;
      }
      var script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.setAttribute("data-ctrl-die", src);
      script.onload = function () { resolve(); };
      script.onerror = function () { reject(new Error("Could not load " + src)); };
      document.head.appendChild(script);
    });
  }

  // callMain() treats an Asyncify unwind as main() returning, then exitJS.
  // Call _main ourselves and wait until the game actually finishes.
  function runMain(Module, args) {
    var argv0 = "./this.program";
    var all = [argv0].concat(args || []);
    var argc = all.length;
    var argv = Module._malloc((argc + 1) * 4);
    var ptrs = [];
    var i;
    var bytes;
    var j;
    var heap;
    for (i = 0; i < argc; i++) {
      bytes = [];
      for (j = 0; j < all[i].length; j++) bytes.push(all[i].charCodeAt(j) & 255);
      bytes.push(0);
      ptrs[i] = Module._malloc(bytes.length);
      // malloc can grow memory and detach the old HEAPU8 view.
      heap = Module.HEAPU8;
      heap.set(bytes, ptrs[i]);
      heap[argv + i * 4] = ptrs[i] & 255;
      heap[argv + i * 4 + 1] = (ptrs[i] >> 8) & 255;
      heap[argv + i * 4 + 2] = (ptrs[i] >> 16) & 255;
      heap[argv + i * 4 + 3] = (ptrs[i] >> 24) & 255;
    }
    heap = Module.HEAPU8;
    heap[argv + argc * 4] = 0;
    heap[argv + argc * 4 + 1] = 0;
    heap[argv + argc * 4 + 2] = 0;
    heap[argv + argc * 4 + 3] = 0;
    var previous = Module.Asyncify.currData;
    var ret = Module._main(argc, argv);
    function freeArgs() {
      var k;
      for (k = 0; k < ptrs.length; k++) Module._free(ptrs[k]);
      Module._free(argv);
    }
    if (Module.Asyncify.currData !== previous) {
      return Module.Asyncify.whenDone().then(function (value) {
        freeArgs();
        return value;
      }, function (err) {
        freeArgs();
        throw err;
      });
    }
    freeArgs();
    return ret;
  }

  function fetchBytes(url) {
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error("Could not load " + url);
      return res.arrayBuffer();
    }).then(function (buf) {
      return new Uint8Array(buf);
    });
  }

  // The game that is running now. Home calls stopGame() on this.
  var current = null;
  // Previous game's IDB write. The next start waits so a save is not missed.
  var afterGame = Promise.resolve();

  function haltedError() {
    var err = new Error("stopped");
    err.halted = true;
    return err;
  }

  function throwIfHalted(session) {
    if (session.halt) throw haltedError();
  }

  // Start one TTY WASM game. Resolves when main() returns.
  function startGame(opts) {
    var term = opts.term;
    var pty = new Pty(term);
    var Module;
    var idb = opts.idbMount;
    var play = opts.playDir;
    // NetHack leaves on TTY EOF. Brogue nodelay treats EOF as "no key".
    var session = { halt: false, pty: pty, module: null, eofExit: opts.factory !== "createBrogue" };
    current = session;

    var onData = null;

    return afterGame.catch(function () {}).then(function () {
      throwIfHalted(session);
      term.resize(opts.cols, opts.rows);
      pty.rows = opts.rows;
      pty.cols = opts.cols;
      // Same clear as the landing TUI. reset() is async and can leave scrollback.
      term.write("\x1b[0m\x1b[2J\x1b[3J\x1b[H\x1b[?25h");
      onData = term.onData(function (data) {
        pty.pushText(data);
      });
      return loadScript(opts.script);
    }).then(function () {
      throwIfHalted(session);
      var factory = window[opts.factory];
      if (typeof factory !== "function") throw new Error(opts.factory + " is missing");
      var moduleArg = {
        locateFile: function (path) {
          return opts.base + path;
        },
        noInitialRun: true,
        print: function (text) {
          term.write(String(text) + "\n");
        },
        printErr: function (text) {
          term.write(String(text) + "\n");
        },
        preRun: [function () {
          // Emscripten caches getenv on first use. Set TERM before that.
          // MODULARIZE keeps FS and ENV on the object passed to the factory.
          moduleArg.ENV.TERM = "xterm-256color";
          moduleArg.ENV.COLORTERM = "truecolor";
          moduleArg.ENV.HOME = "/home/player";
          moduleArg.ENV.USER = "player";
          moduleArg.ENV.LOGNAME = "player";
          var FS = moduleArg.FS;
          try { FS.mkdir("/home"); } catch (e) {}
          try { FS.mkdir("/home/player"); } catch (e) {}
          try { FS.mkdir(idb); } catch (e) {}
          FS.mount(moduleArg.IDBFS, {}, idb);
          try { FS.mkdir(play); } catch (e) {}
        }]
      };
      return factory(moduleArg);
    }).then(function (mod) {
      Module = mod;
      session.module = mod;
      throwIfHalted(session);
      if (!Module.TTY || !Module.Asyncify || !Module._main || !Module._malloc || !Module.HEAPU8) {
        throw new Error("This WASM build is missing TTY, Asyncify, or main");
      }
      pty.bind(Module);
      return syncfs(Module.FS, true);
    }).then(function () {
      throwIfHalted(session);
      // Restore saved files, then refresh the read-only game data.
      copyTree(Module.FS, idb, play);
      if (opts.romDir) copyTree(Module.FS, opts.romDir, play);
      try { Module.FS.mkdir(play + "/save"); } catch (e) {}
      // NetHack lock_file() opens this empty file. Native installs touch it.
      if (opts.needPerm) {
        try { Module.FS.writeFile(play + "/perm", new Uint8Array(0)); } catch (e) {}
      }
      var extra = opts.files || [];
      return extra.reduce(function (chain, file) {
        return chain.then(function () {
          return fetchBytes(file.src).then(function (bytes) {
            Module.FS.writeFile(play + "/" + file.dest, bytes);
          });
        });
      }, Promise.resolve());
    }).then(function () {
      throwIfHalted(session);
      Module.FS.chdir(play);
      return runMain(Module, opts.args || []);
    }).then(function () {
      return finish();
    }, function (err) {
      return finish().then(function () {
        // Home asked the game to leave. That is a normal return, not a start error.
        if (session.halt || (err && err.halted)) return;
        throw err;
      });
    });

    function finish() {
      if (onData) onData.dispose();
      pty.flushOut();
      if (current === session) current = null;
      if (!Module) return Promise.resolve();
      pruneTree(Module.FS, play, idb);
      copyTree(Module.FS, play, idb);
      // Landing can redraw now. The next start waits on this sync.
      afterGame = syncfs(Module.FS, false).catch(function () {});
      return Promise.resolve();
    }
  }

  // Stop the running game and let startGame resolve. IDB sync follows.
  function stopGame() {
    var session = current;
    if (!session) return Promise.resolve();
    session.halt = true;
    session.pty.halt();
    // Brogue napms does not yield, so a delayed kill timer fires late.
    // Throw on the next TTY read instead of waiting.
    if (!session.eofExit) session.pty.kill();
    return new Promise(function (resolve) {
      var tries = 0;
      function wait() {
        if (current !== session) {
          resolve();
          return;
        }
        tries++;
        // NetHack usually leaves on EOF. If it is still up, throw out of
        // the TTY path and let startGame finish. No reload.
        if (session.eofExit && tries === 20) session.pty.kill();
        setTimeout(wait, 50);
      }
      wait();
    });
  }

  window.ctrlDiePty = {
    startGame: startGame,
    stopGame: stopGame
  };
})();
