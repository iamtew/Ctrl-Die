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
  // Layers, back to front: room wash, far cloud, far racks, mid cloud, mid
  // racks, near cloud, floor, near cabinets, cable trays, front cloud, haze.
  // Small status lights blink faint yellow and teal, with mixed timing.
  // Red is very seldom. Clouds stay a background.
  // No image files. No CDN.

  var canvas = document.querySelector(".crt-rack");
  if (!canvas) return;

  var app = null;
  var layers = null;
  var leds = [];
  var clouds = [];
  var blobTex = [];
  var reds = 0;
  var ready = false;

  // Logo ANSI plus the three VFX themes. Clouds use these, very light.
  var CLOUD_HUES = [
    [0, 170, 170],
    [48, 72, 148],
    [0, 128, 128],
    [176, 116, 36],
    [36, 132, 48],
    [200, 200, 200]
  ];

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

  // Soft blob, baked once. Radial fade, no image file.
  function makeBlobs() {
    var i;
    var c;
    var ctx;
    var g;
    var h;
    if (blobTex.length) return;
    for (i = 0; i < CLOUD_HUES.length; i++) {
      h = CLOUD_HUES[i];
      c = document.createElement("canvas");
      c.width = 128;
      c.height = 128;
      ctx = c.getContext("2d");
      g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
      g.addColorStop(0, "rgba(" + h[0] + "," + h[1] + "," + h[2] + ",0.82)");
      g.addColorStop(0.42, "rgba(" + h[0] + "," + h[1] + "," + h[2] + ",0.30)");
      g.addColorStop(1, "rgba(" + h[0] + "," + h[1] + "," + h[2] + ",0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      blobTex.push(PIXI.Texture.from(c));
    }
  }

  function drawClouds(layer, w, h, count, seed, scaleMin, scaleMax, alpha, xOff) {
    var i;
    var spr;
    var s;
    var hue;
    var ox = xOff || 0;
    for (i = 0; i < count; i++) {
      hue = Math.floor(hash(seed, i) * blobTex.length);
      spr = new PIXI.Sprite(blobTex[hue]);
      spr.anchor.set(0.5);
      spr.x = ox + hash(seed + 1, i) * w;
      spr.y = hash(seed + 2, i) * h;
      s = scaleMin + hash(seed + 3, i) * (scaleMax - scaleMin);
      spr.scale.set(s * (0.75 + hash(seed + 4, i) * 0.7), s * (0.7 + hash(seed + 5, i) * 0.5));
      spr.alpha = alpha * (0.65 + hash(seed + 6, i) * 0.35);
      layer.addChild(spr);
      clouds.push({
        s: spr,
        x: spr.x,
        y: spr.y,
        ax: 10 + hash(seed + 7, i) * 22,
        ay: 5 + hash(seed + 8, i) * 12,
        phase: hash(seed + 9, i) * 6.28,
        speed: 0.05 + hash(seed + 10, i) * 0.05
      });
    }
  }

  // Faint status LED. Most are teal or yellow. A few stay dark.
  // Red is never chosen here. Red is very seldom.
  function addLed(layer, x, y, r, seed, i, dim) {
    var roll = hash(seed, i + 20);
    var color = 0x1c1e20;
    var kind = "off";
    var led;
    if (roll > 0.58) {
      color = 0xa89030;
      kind = "yellow";
    } else if (roll > 0.12) {
      color = 0x1a8888;
      kind = "teal";
    }
    led = new PIXI.Graphics().circle(x, y, r).fill({ color: color, alpha: dim * (kind === "off" ? 0.7 : 0.85) });
    layer.addChild(led);
    if (kind !== "off") {
      leds.push({
        g: led,
        kind: kind,
        phase: hash(seed + 3, i) * 6.28,
        speed: 0.45 + hash(seed + 4, i) * 2.8,
        mode: hash(seed + 5, i),
        base: dim
      });
    }
  }

  // Two small front-panel lights, like a real 1U face. Stay faint.
  function addPair(layer, x, y, seed, i, dim) {
    addLed(layer, x, y, 1.45, seed, i * 2, dim);
    addLed(layer, x + 4.4, y, 1.45, seed, i * 2 + 1, dim);
  }

  // Two faint red lamps in the whole room. They stay mostly dark.
  function addRed(layer, x, y, dim, phase) {
    var led = new PIXI.Graphics().circle(x, y, 1.7).fill({ color: 0x7a2424, alpha: dim * 0.18 });
    layer.addChild(led);
    leds.push({ g: led, kind: "red", phase: phase, base: dim });
    reds += 1;
  }

  // One cabinet. Kind is forced on the near sides so the leftover
  // columns read as different gear: tall stack, half rack, blades,
  // drive bays, a blank switch panel, or an open frame.
  function drawCabinet(layer, x, y, w, h, dim, seed, kindForce) {
    var kind = kindForce == null ? Math.floor(hash(seed, 9) * 6) : kindForce;
    var chassis = 0x1c1e20;
    var face = 0x2a2e32;
    var unitH;
    var i;
    var uy;
    var col;
    var row;
    var bayW;
    var bayH;
    var cols;

    if (kind === 1) {
      // Half rack: short box sitting on the floor line of the slot.
      y = y + h * 0.42;
      h = h * 0.58;
    }

    if (kind === 5) {
      // Open frame: posts and a top rail, almost no body.
      addRect(layer, x, y, 4, h, 0x3a4046, dim);
      addRect(layer, x + w - 4, y, 4, h, 0x3a4046, dim);
      addRect(layer, x, y, w, 4, 0x3a4046, dim);
      addRect(layer, x, y + h - 4, w, 4, 0x2a2e32, dim);
    } else {
      addRound(layer, x, y, w, h, 2, chassis, dim);
      addRect(layer, x + 2, y + 2, 3, h - 4, 0x3a4046, dim);
      addRect(layer, x + w - 5, y + 2, 3, h - 4, 0x3a4046, dim);
    }

    if (kind === 2) {
      // Blade chassis: many thin slots, almost a barcode.
      unitH = Math.max(3, Math.round(h / 28));
      for (i = 0; i < 26; i++) {
        uy = y + 5 + i * unitH;
        if (uy + unitH - 1 > y + h - 4) break;
        addRect(layer, x + 6, uy, w - 12, Math.max(2, unitH - 1), face, dim);
        addLed(layer, x + w - 10, uy + 1, 1.35, seed, i, dim);
      }
      return;
    }

    if (kind === 3) {
      // Storage: a wide grid of drive bays.
      cols = w > 56 ? 4 : 3;
      bayW = Math.max(6, Math.round((w - 16) / cols));
      bayH = Math.max(7, Math.round(h / 8));
      for (row = 0; row < 8; row++) {
        for (col = 0; col < cols; col++) {
          uy = y + 8 + row * bayH;
          if (uy + bayH - 2 > y + h - 6) break;
          addRect(layer, x + 7 + col * bayW, uy, bayW - 3, bayH - 3, face, dim);
          addRect(layer, x + 9 + col * bayW, uy + 2, Math.max(2, bayW - 8), 2, 0x3a4046, dim);
          addLed(layer, x + 10 + col * bayW, uy + bayH - 6, 1.3, seed, row * 8 + col, dim);
        }
        addLed(layer, x + w - 10, y + 8 + row * bayH + 3, 1.4, seed, 40 + row, dim);
      }
      return;
    }

    if (kind === 4) {
      // Switch: a tall blank panel, then a few fat port rows.
      addRect(layer, x + 7, y + 8, w - 14, Math.round(h * 0.38), 0x16181a, dim);
      addRect(layer, x + 10, y + 14, w - 20, 3, 0x3a4046, dim * 0.8);
      unitH = Math.max(10, Math.round(h * 0.12));
      for (i = 0; i < 4; i++) {
        uy = y + Math.round(h * 0.44) + i * unitH;
        if (uy + unitH - 2 > y + h - 6) break;
        addRect(layer, x + 7, uy, w - 14, unitH - 3, face, dim);
        for (col = 0; col < 5; col++) {
          addRect(layer, x + 10 + col * Math.max(5, (w - 28) / 5), uy + 3, 3, 3, 0x3a4046, dim);
        }
        addPair(layer, x + w - 16, uy + (unitH - 3) / 2, seed, i, dim);
      }
      return;
    }

    if (kind === 5) {
      unitH = Math.max(10, Math.round(h / 7));
      for (i = 0; i < 3; i++) {
        uy = y + 16 + i * unitH * 1.6;
        if (uy + unitH > y + h - 8) break;
        addRect(layer, x + 6, uy, w - 12, unitH, face, dim);
        addPair(layer, x + w - 18, uy + unitH / 2, seed, i, dim);
      }
      return;
    }

    // Tall stack, or the gear in a half rack: chunky units and a vent line.
    unitH = Math.max(8, Math.round(h / (kind === 1 ? 6 : 11)));
    for (i = 0; i < 12; i++) {
      uy = y + 6 + i * unitH;
      if (uy + unitH - 2 > y + h - 4) break;
      addRect(layer, x + 7, uy, w - 14, unitH - 3, face, dim);
      addRect(layer, x + 10, uy + 3, w - 28, 2, 0x3a4046, dim * 0.85);
      addPair(layer, x + w - 18, uy + (unitH - 3) / 2, seed, i, dim);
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
    var gap;
    leds = [];
    clouds = [];
    reds = 0;
    clearLayer(layers.wash);
    clearLayer(far);
    clearLayer(mid);
    clearLayer(near);
    clearLayer(cables);
    clearLayer(floor);
    clearLayer(layers.cloudFar);
    clearLayer(layers.cloudMid);
    clearLayer(layers.cloudNear);
    clearLayer(layers.cloudFront);
    clearLayer(layers.haze);

    addRect(layers.wash, 0, 0, w, h, 0x0a0c0d, 1);
    addRect(layers.wash, 0, 0, w, h * 0.42, 0x111111, 0.55);
    addRect(floor, 0, h * 0.78, w, h * 0.22, 0x111111, 1);
    addRect(floor, 0, h * 0.78, w, 2, 0x25282c, 0.7);

    // Far row: small cabinets. Cycle kinds so neighbors do not match.
    cabH = Math.round(h * 0.38);
    y = h * 0.34;
    x = w * 0.03;
    for (i = 0; x < w * 0.97; i++) {
      cabW = Math.max(20, Math.round(w * (0.028 + (i % 3) * 0.012)));
      drawCabinet(far, x, y + (i % 2) * 16, cabW, cabH * (0.7 + (i % 3) * 0.12), 0.55, 10 + i, i % 6);
      gap = 6 + (i % 3) * 5;
      x += cabW + gap;
    }

    // Mid row: taller cabinets, still behind the monitor.
    cabH = Math.round(h * 0.52);
    y = h * 0.24;
    x = w * 0.015;
    for (i = 0; x < w * 0.985; i++) {
      cabW = Math.max(30, Math.round(w * (0.042 + (i % 4) * 0.01)));
      drawCabinet(mid, x, y + (i % 3) * 10, cabW, cabH * (0.72 + (i % 3) * 0.12), 0.78, 40 + i, (i + 2) % 6);
      gap = 8 + (i % 3) * 6;
      x += cabW + gap;
    }

    // Near cabinets sit in the leftover side columns. Each side shows
    // different height, width, bay count, blank panel, and gear.
    cabW = Math.max(52, Math.round(w * 0.082));
    cabH = Math.round(h * 0.72);
    y = h * 0.14;
    drawCabinet(near, w * 0.01, y, cabW * 0.92, cabH, 0.96, 80, 0);
    drawCabinet(near, w * 0.01 + cabW * 0.92 + 8, y, cabW * 0.7, cabH, 0.94, 81, 1);
    if (w * 0.01 + cabW * 1.8 < w * 0.3) {
      drawCabinet(near, w * 0.01 + cabW * 1.7 + 12, y + 8, cabW * 0.55, cabH - 8, 0.9, 82, 5);
    }
    drawCabinet(near, w - cabW * 1.15 - w * 0.01, y, cabW * 1.15, cabH, 0.96, 90, 3);
    drawCabinet(near, w - cabW * 1.15 - cabW * 0.62 - w * 0.01 - 8, y, cabW * 0.62, cabH, 0.94, 91, 2);
    if (w - cabW * 2.5 > w * 0.7) {
      drawCabinet(near, w - cabW * 2.5 - w * 0.01 - 14, y + 10, cabW * 0.7, cabH - 10, 0.9, 92, 4);
    }
    addRed(near, w * 0.01 + cabW * 0.92 - 12, y + 16, 0.9, 0.4);
    addRed(near, w - w * 0.01 - 12, y + 18, 0.9, 2.1);

    // A squat computer tower and a small CRT silhouette on each side.
    addRound(near, w * 0.04, h * 0.72, cabW * 0.55, h * 0.16, 2, 0x171717, 0.95);
    addRect(near, w * 0.05, h * 0.745, cabW * 0.2, 3, 0x008080, 0.4);
    addPair(near, w * 0.05 + cabW * 0.24, h * 0.752, 83, 1, 0.7);
    addRound(near, w * 0.12, h * 0.68, cabW * 0.7, h * 0.12, 3, 0x1c1e20, 0.9);
    addRound(near, w * 0.125, h * 0.69, cabW * 0.6, h * 0.08, 2, 0x0c0c0c, 0.95);
    addRound(near, w * 0.9, h * 0.72, cabW * 0.55, h * 0.16, 2, 0x171717, 0.95);
    addRect(near, w * 0.91, h * 0.745, cabW * 0.2, 3, 0x008080, 0.4);
    addPair(near, w * 0.91 + cabW * 0.24, h * 0.752, 93, 1, 0.7);
    addRound(near, w * 0.8, h * 0.68, cabW * 0.7, h * 0.12, 3, 0x1c1e20, 0.9);
    addRound(near, w * 0.805, h * 0.69, cabW * 0.6, h * 0.08, 2, 0x0c0c0c, 0.95);

    // Overhead cable trays and a few drops.
    addRect(cables, 0, h * 0.08, w, 5, 0x25282c, 0.75);
    addRect(cables, 0, h * 0.11, w, 3, 0x1c1e20, 0.7);
    for (i = 0; i < 11; i++) {
      x = w * (0.04 + i * 0.09 + hash(i, 12) * 0.02);
      cables.addChild(
        new PIXI.Graphics()
          .moveTo(x, h * 0.11)
          .lineTo(x + 6, h * 0.2 + hash(i, 7) * 18)
          .stroke({ width: 1.2, color: 0x25282c, alpha: 0.55 })
      );
    }

    // Clouds sit in several depths, including between the rack rows.
    // Light enough to see, still a background. Extra blobs sit in the
    // leftover side columns so they show beside the monitor.
    drawClouds(layers.cloudFar, w, h, 7, 200, 2.6, 4.6, 0.34);
    drawClouds(layers.cloudMid, w, h, 6, 240, 2.0, 3.6, 0.28);
    drawClouds(layers.cloudNear, w, h, 5, 280, 1.6, 3.0, 0.24);
    drawClouds(layers.cloudFront, w, h, 4, 320, 1.8, 3.2, 0.18);
    drawClouds(layers.cloudNear, w * 0.22, h, 3, 360, 1.8, 3.0, 0.30, 0);
    drawClouds(layers.cloudNear, w * 0.22, h, 3, 380, 1.8, 3.0, 0.30, w * 0.78);

    layers.haze.addChild(new PIXI.Graphics().rect(0, 0, w, h).fill({ color: 0x0a0c0d, alpha: 0.04 }));
  }

  function tick() {
    var t = app.ticker.lastTime / 1000;
    var i;
    var led;
    var cloud;
    var cycle;
    for (i = 0; i < leds.length; i++) {
      led = leds[i];
      if (led.kind === "red") {
        // Mostly dark. A short faint blink, then off again.
        cycle = (t * 0.12 + led.phase) % 1;
        led.g.alpha = led.base * (cycle > 0.94 ? 0.72 : 0.12);
      } else {
        // Mixed timing: slow pulse, status blink, or short activity tick.
        if (led.mode < 0.34) {
          cycle = 0.5 + 0.5 * Math.sin(t * led.speed + led.phase);
        } else if (led.mode < 0.68) {
          cycle = ((t * led.speed + led.phase) % 1) > 0.58 ? 1 : 0.18;
        } else {
          cycle = ((t * led.speed * 2.1 + led.phase) % 1) > 0.84 ? 1 : 0.22;
        }
        led.g.alpha = led.base * (0.30 + (led.kind === "yellow" ? 0.48 : 0.42) * cycle);
      }
    }
    for (i = 0; i < clouds.length; i++) {
      cloud = clouds[i];
      cloud.s.x = cloud.x + Math.sin(t * cloud.speed + cloud.phase) * cloud.ax;
      cloud.s.y = cloud.y + Math.cos(t * cloud.speed * 0.7 + cloud.phase) * cloud.ay;
    }
  }

  function syncRack() {
    if (!app || !ready) return;
    var w = Math.max(1, canvas.clientWidth || window.innerWidth);
    var h = Math.max(1, canvas.clientHeight || window.innerHeight);
    app.renderer.resize(w, h);
    drawRoom(w, h);
  }

  function startRack() {
    if (!window.PIXI || !PIXI.Application || !PIXI.Container || !PIXI.Graphics || !PIXI.Sprite) return;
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
      makeBlobs();
      layers = {
        wash: new PIXI.Container(),
        cloudFar: new PIXI.Container(),
        far: new PIXI.Container(),
        cloudMid: new PIXI.Container(),
        mid: new PIXI.Container(),
        cloudNear: new PIXI.Container(),
        floor: new PIXI.Container(),
        near: new PIXI.Container(),
        cables: new PIXI.Container(),
        cloudFront: new PIXI.Container(),
        haze: new PIXI.Container()
      };
      app.stage.addChild(
        layers.wash,
        layers.cloudFar,
        layers.far,
        layers.cloudMid,
        layers.mid,
        layers.cloudNear,
        layers.floor,
        layers.near,
        layers.cables,
        layers.cloudFront,
        layers.haze
      );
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
    ready: function () { return ready; },
    // Clanker count of blinking status lights. Red stays the two rare lamps.
    lights: function () {
      var yellow = 0;
      var teal = 0;
      var red = 0;
      var i;
      for (i = 0; i < leds.length; i++) {
        if (leds[i].kind === "yellow") yellow += 1;
        else if (leds[i].kind === "teal") teal += 1;
        else if (leds[i].kind === "red") red += 1;
      }
      return { yellow: yellow, teal: teal, red: red, n: leds.length };
    }
  };
})();
