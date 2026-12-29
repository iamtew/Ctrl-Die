(function () {
  // CRT control strip. Home, VFX, and degauss sit on the bottom bezel.
  // VFX is old-school CRT glass drawn with vendored PixiJS: scanlines,
  // vignette, phosphor grain, and a light roll. No CDN.

  var canvas = document.querySelector(".crt-vfx");
  var screenEl = document.querySelector(".crt-screen");
  var vfxBtn = document.querySelector('[data-crt="vfx"]');
  var degaussBtn = document.querySelector('[data-crt="degauss"]');
  var homeBtn = document.querySelector('[data-crt="home"]');
  if (!canvas || !screenEl || !vfxBtn || !degaussBtn || !homeBtn) return;

  // VFX starts off. The bezel key toggles it. Degauss turns it on.
  var vfxOn = false;
  var degaussing = false;
  var degaussTimer = 0;
  var app = null;
  var filter = null;
  var sprite = null;
  var ready = false;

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
    "float hash(vec2 p) {",
    "  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);",
    "}",
    "void main(void) {",
    "  vec2 uv = vTextureCoord;",
    "  vec2 px = uv * uResolution;",
    // Scanlines: a light band so the glass reads as a CRT without crushing text.
    "  float scan = 0.88 + 0.12 * sin(px.y * 3.14159265);",
    // Slow roll bar, like a CRT that is not quite locked.
    "  float roll = 0.975 + 0.025 * sin((uv.y + uTime * 0.08) * 6.2831853);",
    // Corner vignette. Keep the middle of the glass open.
    "  vec2 vc = uv - 0.5;",
    "  float vig = smoothstep(1.05, 0.52, length(vc * vec2(1.15, 1.0)));",
    "  float grain = (hash(px + uTime * 12.0) - 0.5) * 0.035;",
    "  float shade = scan * roll * vig + grain;",
    // Degauss: brief chroma split and a bright magnetic bloom.
    "  float mag = uDegauss;",
    "  float split = mag * 0.02 * sin(uTime * 28.0 + uv.y * 18.0);",
    "  vec3 tint = vec3(0.0, 0.03, 0.03);",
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
            uResolution: { value: new Float32Array([w, h]), type: "vec2<f32>" }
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

  function runDegauss() {
    // Degauss lights the CRT glass when VFX is off, and leaves it on.
    // applyVfx writes aria-pressed so the VFX key switches to the ON face.
    if (!vfxOn) vfxOn = true;
    degaussing = true;
    if (filter && filter.resources && filter.resources.crtUniforms) {
      filter.resources.crtUniforms.uniforms.uDegauss = 1;
    }
    screenEl.classList.remove("crt-degauss");
    // Reflow so a second press restarts the glass shear.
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
    ready: function () { return ready; }
  };
})();
