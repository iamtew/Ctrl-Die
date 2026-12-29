(function () {
  // CRT control strip. Home, Help, Settings, VFX, and degauss sit on the
  // bottom bezel. VFX is old-school CRT glass drawn with vendored PixiJS:
  // scanlines, vignette, phosphor grain, and a light roll. Three themes
  // change the glass color and a little of the distortion. Degauss shears
  // the image inside the glass and plays a Web Audio thunk-and-hum. No CDN.

  var canvas = document.querySelector(".crt-vfx");
  var screenEl = document.querySelector(".crt-screen");
  var vfxBtn = document.querySelector('[data-crt="vfx"]');
  var degaussBtn = document.querySelector('[data-crt="degauss"]');
  var homeBtn = document.querySelector('[data-crt="home"]');
  if (!canvas || !screenEl || !vfxBtn || !degaussBtn || !homeBtn) return;

  // VFX starts off. The bezel key toggles it. Degauss turns it on.
  // Teal is the current glass. Amber and Green shift color and warp.
  var THEMES = {
    teal: { tint: [0.00, 0.03, 0.03], scan: 0.12, roll: 0.025, vig: 0.52, grain: 0.035, barrel: 0.035 },
    amber: { tint: [0.07, 0.035, 0.00], scan: 0.16, roll: 0.040, vig: 0.48, grain: 0.045, barrel: 0.060 },
    green: { tint: [0.00, 0.055, 0.012], scan: 0.10, roll: 0.018, vig: 0.56, grain: 0.028, barrel: 0.025 }
  };
  var themeName = "teal";
  var vfxOn = false;
  var degaussing = false;
  var degaussTimer = 0;
  var app = null;
  var filter = null;
  var sprite = null;
  var ready = false;
  // One AudioContext for the page. Browsers start it suspended until a click.
  var audioCtx = null;
  var lastSoundAt = 0;
  var lastSoundState = "";

  // PixiJS 8 Filter.from does not fill the default vertex. Pass it ourselves.
  var VERT = [
    "in vec2 aPosition;",
    "out vec2 vTextureCoord;",
    "uniform vec4 uInputSize;",
    "uniform vec4 uOutputFrame;",
    "uniform vec4 uOutputTexture;",
    "vec4 filterVertexPosition(void) {",
    "  vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;",
    "  position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;",
    "  position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;",
    "  return vec4(position, 0.0, 1.0);",
    "}",
    "vec2 filterTextureCoord(void) {",
    "  return aPosition * (uOutputFrame.zw * uInputSize.zw);",
    "}",
    "void main(void) {",
    "  gl_Position = filterVertexPosition();",
    "  vTextureCoord = filterTextureCoord();",
    "}"
  ].join("\n");

  var FRAG = [
    "in vec2 vTextureCoord;",
    "out vec4 finalColor;",
    "uniform sampler2D uTexture;",
    "uniform float uTime;",
    "uniform float uDegauss;",
    "uniform vec2 uResolution;",
    "uniform vec3 uTint;",
    "uniform float uScanAmp;",
    "uniform float uRollAmp;",
    "uniform float uVig;",
    "uniform float uGrain;",
    "uniform float uBarrel;",
    "float hash(vec2 p) {",
    "  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);",
    "}",
    "void main(void) {",
    "  vec2 uv = vTextureCoord;",
    // Light barrel so each theme can warp the glass a little differently.
    "  vec2 cc = uv - 0.5;",
    "  uv += cc * dot(cc, cc) * uBarrel;",
    "  vec2 px = uv * uResolution;",
    // Scanlines: a light band so the glass reads as a CRT without crushing text.
    "  float scan = (1.0 - uScanAmp) + uScanAmp * sin(px.y * 3.14159265);",
    // Slow roll bar, like a CRT that is not quite locked.
    "  float roll = (1.0 - uRollAmp) + uRollAmp * sin((uv.y + uTime * 0.08) * 6.2831853);",
    // Corner vignette. Keep the middle of the glass open.
    "  vec2 vc = uv - 0.5;",
    "  float vig = smoothstep(1.05, uVig, length(vc * vec2(1.15, 1.0)));",
    "  float grain = (hash(px + uTime * 12.0) - 0.5) * uGrain;",
    "  float shade = scan * roll * vig + grain;",
    // Degauss: brief chroma split and a bright magnetic bloom.
    "  float mag = uDegauss;",
    "  float split = mag * 0.02 * sin(uTime * 28.0 + uv.y * 18.0);",
    "  vec3 tint = uTint;",
    "  tint.r += mag * 0.35 * sin(uTime * 22.0);",
    "  tint.b += mag * 0.35 * cos(uTime * 19.0);",
    "  float alpha = clamp(1.0 - shade, 0.02, 0.28) + mag * 0.22;",
    "  finalColor = vec4(tint + vec3(split, 0.0, -split), alpha);",
    "}"
  ].join("\n");

  function setPressed() {
    vfxBtn.setAttribute("aria-pressed", vfxOn ? "true" : "false");
  }

  function showCanvas(show) {
    if (show) canvas.removeAttribute("hidden");
    else canvas.setAttribute("hidden", "");
  }

  function syncSize() {
    if (!app || !sprite) return;
    var w = Math.max(1, screenEl.clientWidth);
    var h = Math.max(1, screenEl.clientHeight);
    app.renderer.resize(w, h);
    sprite.width = w;
    sprite.height = h;
    if (filter && filter.resources && filter.resources.crtUniforms) {
      filter.resources.crtUniforms.uniforms.uResolution = new Float32Array([w, h]);
    }
  }

  function themeOf(name) {
    return THEMES[name] || THEMES.teal;
  }

  function applyTheme() {
    var t = themeOf(themeName);
    var u;
    if (!filter || !filter.resources || !filter.resources.crtUniforms) return;
    u = filter.resources.crtUniforms.uniforms;
    u.uTint = new Float32Array(t.tint);
    u.uScanAmp = t.scan;
    u.uRollAmp = t.roll;
    u.uVig = t.vig;
    u.uGrain = t.grain;
    u.uBarrel = t.barrel;
  }

  function setTheme(name) {
    if (!THEMES[name]) return themeName;
    themeName = name;
    applyTheme();
    return themeName;
  }

  function applyVfx() {
    setPressed();
    // Keep the canvas up while degauss runs, even if VFX is off.
    showCanvas(vfxOn || degaussing);
    if (app && app.ticker) {
      if (vfxOn || degaussing) app.ticker.start();
      else app.ticker.stop();
    }
  }

  function endDegauss() {
    degaussing = false;
    if (filter && filter.resources && filter.resources.crtUniforms) {
      filter.resources.crtUniforms.uniforms.uDegauss = 0;
    }
    screenEl.classList.remove("crt-degauss");
    applyVfx();
  }

  function tick() {
    if (!filter || !filter.resources || !filter.resources.crtUniforms) return;
    var u = filter.resources.crtUniforms.uniforms;
    u.uTime += 0.016;
    if (degaussing) {
      u.uDegauss = Math.max(0, u.uDegauss - 0.03);
    }
  }

  function startPixi() {
    if (!window.PIXI || !PIXI.Application || !PIXI.Filter || !PIXI.Sprite) {
      showCanvas(false);
      return;
    }
    app = new PIXI.Application();
    var w = Math.max(1, screenEl.clientWidth);
    var h = Math.max(1, screenEl.clientHeight);
    app.init({
      canvas: canvas,
      width: w,
      height: h,
      backgroundAlpha: 0,
      antialias: false,
      preference: "webgl",
      autoDensity: true,
      resolution: window.devicePixelRatio || 1
    }).then(function () {
      var vert = (PIXI.defaultFilterVert) ? PIXI.defaultFilterVert : VERT;
      filter = PIXI.Filter.from({
        gl: { vertex: vert, fragment: FRAG },
        resources: {
          crtUniforms: {
            uTime: { value: 0, type: "f32" },
            uDegauss: { value: 0, type: "f32" },
            uResolution: { value: new Float32Array([w, h]), type: "vec2<f32>" },
            uTint: { value: new Float32Array(THEMES.teal.tint), type: "vec3<f32>" },
            uScanAmp: { value: THEMES.teal.scan, type: "f32" },
            uRollAmp: { value: THEMES.teal.roll, type: "f32" },
            uVig: { value: THEMES.teal.vig, type: "f32" },
            uGrain: { value: THEMES.teal.grain, type: "f32" },
            uBarrel: { value: THEMES.teal.barrel, type: "f32" }
          }
        }
      });
      sprite = new PIXI.Sprite(PIXI.Texture.WHITE);
      sprite.width = w;
      sprite.height = h;
      sprite.filters = [filter];
      app.stage.addChild(sprite);
      app.ticker.add(tick);
      ready = true;
      applyTheme();
      applyVfx();
      syncSize();
    }).catch(function () {
      app = null;
      showCanvas(false);
    });
  }

  function toggleVfx() {
    vfxOn = !vfxOn;
    applyVfx();
  }

  // CRT degauss is a thunk, then a 50/60 Hz coil hum that the PTC fades.
  // Mix a few layers, filter them, and let a resonant peak ring the cabinet.
  function playDegaussSound() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      if (!audioCtx) audioCtx = new AC();
    } catch (err) {
      return;
    }
    var ctx = audioCtx;

    function start() {
      var now = ctx.currentTime;
      var dur = 1.7;
      lastSoundAt = Date.now();
      lastSoundState = ctx.state;

      var master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.5, now + 0.018);
      master.gain.exponentialRampToValueAtTime(0.16, now + 0.28);
      master.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      master.connect(ctx.destination);

      // Cabinet low-pass with a resonant peak around the coil.
      var peak = ctx.createBiquadFilter();
      peak.type = "peaking";
      peak.frequency.value = 110;
      peak.Q.value = 7;
      peak.gain.value = 9;

      var lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(980, now);
      lp.frequency.exponentialRampToValueAtTime(160, now + dur);
      lp.Q.value = 5.2;
      peak.connect(lp);
      lp.connect(master);

      function osc(type, freq, endFreq, amp, stopAt, dest) {
        var o = ctx.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(freq, now);
        o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + stopAt);
        var g = ctx.createGain();
        g.gain.setValueAtTime(amp, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + stopAt);
        o.connect(g);
        g.connect(dest);
        o.start(now);
        o.stop(now + stopAt + 0.04);
      }

      // Initial thunk as the coil takes the current surge.
      osc("sine", 92, 38, 0.95, 0.22, peak);
      // Mains hum and harmonics while the PTC heats and current falls.
      osc("sawtooth", 50, 46, 0.42, dur, peak);
      osc("square", 100, 92, 0.18, dur, peak);
      osc("sine", 150, 138, 0.08, dur * 0.85, peak);
      // Shadow-mask ring: a short metallic ping through a narrow band.
      var ring = ctx.createOscillator();
      ring.type = "triangle";
      ring.frequency.setValueAtTime(430, now);
      ring.frequency.exponentialRampToValueAtTime(190, now + 0.55);
      var ringF = ctx.createBiquadFilter();
      ringF.type = "bandpass";
      ringF.frequency.value = 360;
      ringF.Q.value = 9;
      var ringG = ctx.createGain();
      ringG.gain.setValueAtTime(0.26, now);
      ringG.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
      ring.connect(ringF);
      ringF.connect(ringG);
      ringG.connect(master);
      ring.start(now);
      ring.stop(now + 0.66);

      // Magnetic rush: a short burst of filtered noise.
      var nLen = Math.max(1, Math.floor(ctx.sampleRate * 0.32));
      var buf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      var data = buf.getChannelData(0);
      var i;
      for (i = 0; i < nLen; i++) data[i] = Math.random() * 2 - 1;
      var noise = ctx.createBufferSource();
      noise.buffer = buf;
      var nFilt = ctx.createBiquadFilter();
      nFilt.type = "bandpass";
      nFilt.frequency.value = 210;
      nFilt.Q.value = 2.4;
      var nG = ctx.createGain();
      nG.gain.setValueAtTime(0.32, now);
      nG.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      noise.connect(nFilt);
      nFilt.connect(nG);
      nG.connect(peak);
      noise.start(now);
    }

    function safeStart() {
      try { start(); } catch (err) {}
    }

    if (ctx.state === "suspended") {
      ctx.resume().then(safeStart).catch(function () {});
    } else {
      safeStart();
    }
  }

  function runDegauss() {
    // Degauss lights the CRT glass when VFX is off, and leaves it on.
    // applyVfx writes aria-pressed so the VFX key switches to the ON face.
    if (!vfxOn) vfxOn = true;
    degaussing = true;
    playDegaussSound();
    if (filter && filter.resources && filter.resources.crtUniforms) {
      filter.resources.crtUniforms.uniforms.uDegauss = 1;
    }
    screenEl.classList.remove("crt-degauss");
    // Reflow so a second press restarts the inner-image shear.
    void screenEl.offsetWidth;
    screenEl.classList.add("crt-degauss");
    applyVfx();
    if (degaussTimer) window.clearTimeout(degaussTimer);
    degaussTimer = window.setTimeout(endDegauss, 1000);
  }

  function goHome() {
    if (typeof window.ctrlDieHome === "function") window.ctrlDieHome();
  }

  // Do not stop the click. The landing refocuses the terminal on a body click,
  // otherwise keys stay dead after a Meat Bag presses a bezel button.
  vfxBtn.addEventListener("click", function () {
    toggleVfx();
  });
  degaussBtn.addEventListener("click", function () {
    runDegauss();
  });
  homeBtn.addEventListener("click", function () {
    goHome();
  });

  setPressed();
  startPixi();
  if (window.ResizeObserver) new ResizeObserver(syncSize).observe(screenEl);
  window.addEventListener("resize", syncSize);

  window.ctrlDieCrt = {
    vfx: function () { return vfxOn; },
    degaussing: function () { return degaussing; },
    ready: function () { return ready; },
    theme: function () { return themeName; },
    setTheme: setTheme,
    soundAt: function () { return lastSoundAt; },
    soundState: function () { return lastSoundState || (audioCtx && audioCtx.state) || ""; }
  };
})();

(function () {
  // Server-rack room behind the CRT. Drawn with the same vendored PixiJS as
  // VFX. Separate canvas from .crt-vfx so the glass overlay can stay hidden.
  // Layers, back to front: room wash, far racks, mid racks, near cabinets,
  // cable trays, floor, then a haze. LEDs pulse. No image files. No CDN.

  var canvas = document.querySelector(".crt-rack");
  if (!canvas) return;

  var app = null;
  var layers = null;
  var leds = [];
  var haze = null;
  var ready = false;

  // Stable 0..1 from two ints. Resize redraws the same room.
  function hash(a, b) {
    var n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  function clearLayer(layer) {
    var kids = layer.removeChildren();
    var i;
    for (i = 0; i < kids.length; i++) kids[i].destroy();
  }

  function addRect(layer, x, y, w, h, color, alpha) {
    var g = new PIXI.Graphics().rect(x, y, w, h).fill({ color: color, alpha: alpha == null ? 1 : alpha });
    layer.addChild(g);
    return g;
  }

  function addRound(layer, x, y, w, h, r, color, alpha) {
    var g = new PIXI.Graphics().roundRect(x, y, w, h, r).fill({ color: color, alpha: alpha == null ? 1 : alpha });
    layer.addChild(g);
    return g;
  }

  // One cabinet: posts, stacked units, vents, and LED dots.
  function drawCabinet(layer, x, y, w, h, dim, seed) {
    var unitH = Math.max(7, Math.round(h / 14));
    var i;
    var uy;
    var led;
    var on;
    addRound(layer, x, y, w, h, 2, 0x111111, dim);
    addRect(layer, x + 2, y + 2, 3, h - 4, 0x25282c, dim);
    addRect(layer, x + w - 5, y + 2, 3, h - 4, 0x25282c, dim);
    for (i = 0; i < 13; i++) {
      uy = y + 6 + i * unitH;
      if (uy + unitH - 2 > y + h - 4) break;
      addRect(layer, x + 7, uy, w - 14, unitH - 2, 0x171717, dim);
      addRect(layer, x + 9, uy + 2, w - 28, 1, 0x1c1e20, dim * 0.9);
      on = hash(seed, i) > 0.38;
      led = new PIXI.Graphics()
        .circle(x + w - 12, uy + (unitH - 2) / 2, 1.4)
        .fill({ color: on ? 0x008080 : 0x1c1e20, alpha: dim });
      layer.addChild(led);
      if (on) leds.push({ g: led, phase: hash(seed + 3, i) * 6.28, base: dim });
    }
  }

  function drawRoom(w, h) {
    var far = layers.far;
    var mid = layers.mid;
    var near = layers.near;
    var cables = layers.cables;
    var floor = layers.floor;
    var i;
    var x;
    var cabW;
    var cabH;
    var y;
    leds = [];
    clearLayer(far);
    clearLayer(mid);
    clearLayer(near);
    clearLayer(cables);
    clearLayer(floor);
    if (haze) {
      haze.destroy();
      haze = null;
    }

    addRect(far, 0, 0, w, h, 0x0a0c0d, 1);
    addRect(far, 0, 0, w, h * 0.42, 0x111111, 0.55);
    addRect(floor, 0, h * 0.78, w, h * 0.22, 0x111111, 1);
    addRect(floor, 0, h * 0.78, w, 2, 0x25282c, 0.7);

    // Far row: small cabinets along the back wall.
    cabW = Math.max(28, Math.round(w * 0.045));
    cabH = Math.round(h * 0.38);
    y = h * 0.34;
    for (i = 0, x = w * 0.04; x < w * 0.96; i++, x += cabW + 8) {
      drawCabinet(far, x, y + hash(i, 1) * 10, cabW, cabH, 0.38, 10 + i);
    }

    // Mid row: taller cabinets, still behind the monitor.
    cabW = Math.max(40, Math.round(w * 0.062));
    cabH = Math.round(h * 0.52);
    y = h * 0.24;
    for (i = 0, x = w * 0.02; x < w * 0.98; i++, x += cabW + 14) {
      drawCabinet(mid, x, y + hash(i, 4) * 8, cabW, cabH, 0.62, 40 + i);
    }

    // Near cabinets sit in the leftover side columns.
    cabW = Math.max(52, Math.round(w * 0.08));
    cabH = Math.round(h * 0.7);
    y = h * 0.16;
    drawCabinet(near, w * 0.015, y, cabW, cabH, 0.92, 80);
    drawCabinet(near, w * 0.015 + cabW + 10, y + 18, cabW * 0.86, cabH - 18, 0.88, 81);
    drawCabinet(near, w - cabW - w * 0.015, y, cabW, cabH, 0.92, 90);
    drawCabinet(near, w - cabW * 1.86 - w * 0.015 - 10, y + 22, cabW * 0.86, cabH - 22, 0.88, 91);

    // A squat computer tower and a small CRT silhouette on each side.
    addRound(near, w * 0.04, h * 0.72, cabW * 0.55, h * 0.16, 2, 0x171717, 0.95);
    addRect(near, w * 0.05, h * 0.745, cabW * 0.2, 3, 0x008080, 0.55);
    addRound(near, w * 0.12, h * 0.68, cabW * 0.7, h * 0.12, 3, 0x1c1e20, 0.9);
    addRound(near, w * 0.125, h * 0.69, cabW * 0.6, h * 0.08, 2, 0x0c0c0c, 0.95);
    addRound(near, w * 0.9, h * 0.72, cabW * 0.55, h * 0.16, 2, 0x171717, 0.95);
    addRect(near, w * 0.91, h * 0.745, cabW * 0.2, 3, 0x008080, 0.55);
    addRound(near, w * 0.8, h * 0.68, cabW * 0.7, h * 0.12, 3, 0x1c1e20, 0.9);
    addRound(near, w * 0.805, h * 0.69, cabW * 0.6, h * 0.08, 2, 0x0c0c0c, 0.95);

    // Overhead cable trays and a few drops.
    addRect(cables, 0, h * 0.08, w, 5, 0x25282c, 0.75);
    addRect(cables, 0, h * 0.11, w, 3, 0x1c1e20, 0.7);
    for (i = 0; i < 9; i++) {
      x = w * (0.06 + i * 0.11);
      cables.addChild(
        new PIXI.Graphics()
          .moveTo(x, h * 0.11)
          .lineTo(x + 6, h * 0.2 + hash(i, 7) * 18)
          .stroke({ width: 1.2, color: 0x25282c, alpha: 0.55 })
      );
    }

    haze = new PIXI.Graphics().rect(0, 0, w, h).fill({ color: 0x0a0c0d, alpha: 0.18 });
    layers.haze.addChild(haze);
  }

  function tick() {
    var t = app.ticker.lastTime / 700;
    var i;
    var led;
    for (i = 0; i < leds.length; i++) {
      led = leds[i];
      led.g.alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t + led.phase));
    }
  }

  function syncRack() {
    if (!app || !ready) return;
    var w = Math.max(1, canvas.clientWidth || window.innerWidth);
    var h = Math.max(1, canvas.clientHeight || window.innerHeight);
    app.renderer.resize(w, h);
    if (layers.haze) clearLayer(layers.haze);
    drawRoom(w, h);
  }

  function startRack() {
    if (!window.PIXI || !PIXI.Application || !PIXI.Container || !PIXI.Graphics) return;
    app = new PIXI.Application();
    var w = Math.max(1, canvas.clientWidth || window.innerWidth);
    var h = Math.max(1, canvas.clientHeight || window.innerHeight);
    app.init({
      canvas: canvas,
      width: w,
      height: h,
      background: 0x0a0c0d,
      antialias: true,
      preference: "webgl",
      autoDensity: true,
      resolution: window.devicePixelRatio || 1
    }).then(function () {
      layers = {
        far: new PIXI.Container(),
        mid: new PIXI.Container(),
        near: new PIXI.Container(),
        cables: new PIXI.Container(),
        floor: new PIXI.Container(),
        haze: new PIXI.Container()
      };
      app.stage.addChild(layers.far, layers.mid, layers.floor, layers.near, layers.cables, layers.haze);
      ready = true;
      drawRoom(w, h);
      app.ticker.add(tick);
      syncRack();
    }).catch(function () {
      app = null;
    });
  }

  startRack();
  if (window.ResizeObserver) new ResizeObserver(syncRack).observe(canvas);
  window.addEventListener("resize", syncRack);

  window.ctrlDieRack = {
    ready: function () { return ready; }
  };
})();
