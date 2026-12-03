/* =====================================================
   DEBANJAN'S CINEMATIC WORLD  -  cinematic.js
   Sections:  helpers | text split | intro control | particles + comets |
              3D tilt | cursor | rose garden | music | fullscreen | surprise
   ===================================================== */
(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const PALETTE = ["#ffc857", "#ffc857", "#ffe08a", "#19f0ff", "#2f6bff", "#7a3cff", "#ff4fa3"];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  const C = typeof CONFIG !== "undefined" ? CONFIG : {};

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  /* ---------- split text into animated letters ---------- */
  $$(".split").forEach(el => {
    const text = el.textContent.trim();
    el.setAttribute("aria-label", text);
    el.textContent = "";
    let i = 0;
    text.split(" ").forEach((word, wi, all) => {
      const w = document.createElement("span");
      w.className = "w";
      w.setAttribute("aria-hidden", "true");
      [...word].forEach(ch => {
        const s = document.createElement("span");
        s.className = "l";
        s.textContent = ch;
        s.style.setProperty("--i", i++);
        w.appendChild(s);
      });
      el.appendChild(w);
      if (wi < all.length - 1) { el.appendChild(document.createTextNode(" ")); i++; }
    });
  });

  /* ---------- reveal on scroll + side navigation ---------- */
  const revealIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); }
  }), { threshold: 0.35 });
  $$("[data-reveal], .chapter .split").forEach(el => revealIO.observe(el));

  const dots = $$(".dots a");
  const navIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) dots.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
  }), { threshold: 0.5 });
  ["intro", "garden", "moments", "portrait", "surprise"].forEach(id => navIO.observe(document.getElementById(id)));

  /* ---------- intro control: lock scroll, skip, replay ---------- */
  const intro = $("#intro");
  let introStart = performance.now();
  let readyTimer = 0;

  const portrait = new CrystalPortrait($("#asciiMain"), { size: innerWidth < 600 ? 3.2 : 3.6, zoom: true, zoomTo: 1.3 });
  $("#photoBtn").addEventListener("click", e => {
    const on = document.body.classList.toggle("show-photo");
    e.currentTarget.setAttribute("aria-pressed", String(on));
  });

  function finishIntro() {
    clearTimeout(readyTimer);
    document.body.classList.remove("intro-lock");
    document.body.classList.add("ready");
  }
  function playIntro() {
    clearTimeout(readyTimer);
    window.scrollTo({ top: 0, behavior: "instant" });
    document.body.classList.remove("ready", "past");
    document.body.classList.add("intro-lock");
    intro.classList.remove("play", "skip");
    void intro.offsetWidth;                       // restart the CSS animations
    intro.classList.add("play");
    introStart = performance.now();
    portrait.start(3.1);                          // crystals begin when the portal opens the frame
    if (reduced) { intro.classList.add("skip"); portrait.finish(); finishIntro(); return; }
    readyTimer = setTimeout(finishIntro, 6600);
  }
  $("#skipBtn").addEventListener("click", () => { intro.classList.add("skip"); introStart -= 14000; portrait.finish(); finishIntro(); });
  $("#cinemaReplay").addEventListener("click", playIntro);
  $("#brand").addEventListener("click", e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  addEventListener("scroll", () => document.body.classList.toggle("past", scrollY > innerHeight * 0.5), { passive: true });

  /* ---------- canvases ---------- */
  const fx = $("#fx"), fctx = fx.getContext("2d");
  const gc = $("#garden-canvas"), g = gc.getContext("2d");
  let W = 0, H = 0;
  function resize() {
    W = innerWidth; H = innerHeight;
    for (const c of [fx, gc]) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); }
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    layoutGarden();
  }

  /* glowing dot sprites */
  function dotSprite(color) {
    const s = 64, c = document.createElement("canvas");
    c.width = c.height = s;
    const x = c.getContext("2d"), gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, "#fff"); gr.addColorStop(.18, color); gr.addColorStop(.5, color + "55"); gr.addColorStop(1, color + "00");
    x.fillStyle = gr; x.fillRect(0, 0, s, s);
    return c;
  }
  const dotSprites = PALETTE.map(dotSprite);
  const glowDot = dotSprite("#ffd9a0");

  /* ---------- golden + colourful particles and orbiting light trails ---------- */
  const fxHeart = heartSprite(14, "#ff5d8f");
  const COUNT = C.particles ?? 110;
  const parts = Array.from({ length: COUNT }, () => ({
    x: Math.random(), y: Math.random(), r: rand(5, 18), vx: rand(-.004, .004), vy: rand(-.012, -.002),
    k: Math.floor(Math.random() * dotSprites.length), p: rand(0, TAU), s: rand(.5, 1.6), heart: Math.random() < .22
  }));
  const comets = Array.from({ length: 6 }, (_, i) => ({
    a: rand(0, TAU), sp: (i % 2 ? -1 : 1) * rand(.5, .9), rx: 1 + i * .045, tilt: rand(-.7, .7),
    hue: ["#19f0ff", "#ff4fa3", "#ffc857", "#7a3cff", "#2f6bff", "#ff4fa3"][i], hist: []
  }));
  const mouse = { x: 0, y: 0, nx: 0, ny: 0 };

  function drawFX(t, dt) {
    fctx.globalCompositeOperation = "source-over";
    fctx.clearRect(0, 0, W, H);
    const age = (performance.now() - introStart) / 1000;
    const fadeIn = clamp(age / 1.2);
    fctx.globalCompositeOperation = "lighter";
    for (const p of parts) {
      p.x += (p.vx + mouse.nx * .0006) * dt * p.s; p.y += p.vy * dt * p.s;
      if (p.y < -.05) { p.y = 1.05; p.x = Math.random(); }
      if (p.x < -.05) p.x = 1.05; if (p.x > 1.05) p.x = -.05;
      const tw = .55 + .45 * Math.sin(t / 700 * p.s + p.p);
      fctx.globalAlpha = tw * .8 * fadeIn;
      const r = p.r;
      if (p.heart) { fctx.globalAlpha *= .8; fctx.drawImage(fxHeart, p.x * W - r, p.y * H - r, r * 2, r * 2); }
      else fctx.drawImage(dotSprites[p.k], p.x * W - r, p.y * H - r, r * 2, r * 2);
    }
    // light trails around the photo (only while the opening is on screen, drawn behind the photo)
    if (scrollY < H * .9) {
      const f = $(".frame").getBoundingClientRect();
      const cx = f.left + f.width / 2, cy = f.top + f.height / 2;
      const on = clamp((age - 3) / 1.5);
      if (on > 0 && f.width) {
        const rBase = Math.hypot(f.width, f.height) / 2 * 1.02;
        for (const c of comets) {
          c.a += c.sp * dt * .9;
          const rx = rBase * c.rx * .9 + f.width * .06, ry = rBase * c.rx * 1.02;
          const ex = Math.cos(c.a) * rx, ey = Math.sin(c.a) * ry;
          const x = cx + ex * Math.cos(c.tilt) - ey * Math.sin(c.tilt), y = cy + ex * Math.sin(c.tilt) + ey * Math.cos(c.tilt);
          c.hist.push([x, y]); if (c.hist.length > 46) c.hist.shift();
          fctx.strokeStyle = c.hue; fctx.lineCap = "round";
          for (let i = 1; i < c.hist.length; i++) {
            const q = i / c.hist.length;
            fctx.globalAlpha = q * q * .8 * on; fctx.lineWidth = 1 + q * 3.2;
            fctx.beginPath(); fctx.moveTo(c.hist[i - 1][0], c.hist[i - 1][1]); fctx.lineTo(c.hist[i][0], c.hist[i][1]); fctx.stroke();
          }
          fctx.globalAlpha = on; fctx.drawImage(glowDot, x - 16, y - 16, 32, 32);
        }
      }
    }
    fctx.globalAlpha = 1;
  }

  /* ---------- 3D tilt of the photo (follows pointer, subtle) ---------- */
  const tilt = $("#tilt");
  let tx = 0, ty = 0, cx = 0, cy = 0;
  addEventListener("pointermove", e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.nx = e.clientX / innerWidth - .5; mouse.ny = e.clientY / innerHeight - .5;
    tx = mouse.nx * 14; ty = -mouse.ny * 10;
    document.body.classList.add("has-cursor");
  }, { passive: true });
  addEventListener("deviceorientation", e => {
    if (e.gamma == null) return;
    tx = clamp(e.gamma / 45, -1, 1) * 10; ty = clamp((e.beta - 45) / 45, -1, 1) * -7;
  }, { passive: true });
  function updateTilt() {
    cx += (tx - cx) * .08; cy += (ty - cy) * .08;
    tilt.style.setProperty("--ry", cx.toFixed(2) + "deg");
    tilt.style.setProperty("--rx", cy.toFixed(2) + "deg");
  }

  /* ---------- glowing cursor ---------- */
  const glow = $(".cur-glow"), ring = $(".cur-ring");
  let gx = 0, gy = 0;
  document.addEventListener("pointerover", e => ring.classList.toggle("hot", !!e.target.closest("a,button,label,input,.magic")));
  function updateCursor() {
    gx += (mouse.x - gx) * .12; gy += (mouse.y - gy) * .12;
    glow.style.transform = `translate(${gx}px,${gy}px)`;
    ring.style.transform = `translate(${mouse.x}px,${mouse.y}px)`;
  }

  /* =====================================================
     ROSE GARDEN (fixed canvas behind the chapters)
     ===================================================== */
  function roseSprite(R, blur, tone = 0) {
    const pad = Math.ceil(blur * 3 + R * .25), S = Math.ceil(R * 2 + pad * 2);
    const c = document.createElement("canvas"); c.width = c.height = S;
    const x = c.getContext("2d");
    if (blur) x.filter = `blur(${blur}px)`;
    x.translate(S / 2, S / 2);
    const gl = x.createRadialGradient(0, 0, R * .3, 0, 0, R * 1.2);
    gl.addColorStop(0, "rgba(255,40,90,.35)"); gl.addColorStop(1, "rgba(255,40,90,0)");
    x.fillStyle = gl; x.beginPath(); x.arc(0, 0, R * 1.2, 0, TAU); x.fill();
    const layers = [[8, .6, .42], [7, .5, .4], [6, .42, .36], [5, .32, .31], [5, .22, .26], [4, .13, .2]];
    layers.forEach(([n, d, pr], k) => {
      for (let j = 0; j < n; j++) {
        const a = j * TAU / n + k * .8;
        x.save(); x.rotate(a); x.translate(R * d, 0); x.rotate(.25);
        const L = 20 + k * 5 + tone;
        const gr = x.createRadialGradient(-R * pr * .2, 0, 0, 0, 0, R * pr * 1.05);
        gr.addColorStop(0, `hsl(354 85% ${L + 16}%)`); gr.addColorStop(.7, `hsl(350 82% ${L + 4}%)`); gr.addColorStop(1, `hsl(347 80% ${Math.max(8, L - 10)}%)`);
        x.fillStyle = gr; x.strokeStyle = "rgba(60,0,18,.55)"; x.lineWidth = Math.max(1, R * .012);
        x.beginPath(); x.ellipse(0, 0, R * pr * 1.12, R * pr * .92, 0, 0, TAU); x.fill(); x.stroke();
        x.restore();
      }
    });
    x.strokeStyle = "rgba(255,160,180,.4)"; x.lineWidth = Math.max(1, R * .02); x.beginPath();
    for (let t = 0; t < 9; t += .15) { const r = R * .02 + t * R * .016; x.lineTo(Math.cos(t) * r, Math.sin(t) * r); }
    x.stroke();
    const hl = x.createRadialGradient(-R * .25, -R * .3, 0, -R * .25, -R * .3, R * .5);
    hl.addColorStop(0, "rgba(255,200,210,.28)"); hl.addColorStop(1, "rgba(255,200,210,0)");
    x.fillStyle = hl; x.beginPath(); x.arc(-R * .25, -R * .3, R * .5, 0, TAU); x.fill();
    return { c, S };
  }
  function petalSprite(w, h, blur) {
    const pad = Math.ceil(blur * 3 + 4), c = document.createElement("canvas");
    c.width = Math.ceil(w + pad * 2); c.height = Math.ceil(h + pad * 2);
    const x = c.getContext("2d"); if (blur) x.filter = `blur(${blur}px)`;
    x.translate(c.width / 2, c.height / 2);
    const gr = x.createLinearGradient(0, -h / 2, 0, h / 2);
    gr.addColorStop(0, "#ff7da0"); gr.addColorStop(.6, "#e0204f"); gr.addColorStop(1, "#8a0c2c");
    x.fillStyle = gr; x.beginPath();
    x.moveTo(0, -h / 2); x.bezierCurveTo(w * .75, -h * .35, w * .6, h * .45, 0, h / 2); x.bezierCurveTo(-w * .6, h * .45, -w * .75, -h * .35, 0, -h / 2);
    x.fill();
    return c;
  }
  function heartSprite(S, color) {
    const c = document.createElement("canvas"); c.width = c.height = S * 2;
    const x = c.getContext("2d"); x.translate(S, S * 1.05); x.scale(S * .5, S * .5);
    x.shadowColor = color; x.shadowBlur = 30; x.fillStyle = color;
    x.beginPath(); x.moveTo(0, .7); x.bezierCurveTo(-1.5, -.3, -.7, -1.1, 0, -.4); x.bezierCurveTo(.7, -1.1, 1.5, -.3, 0, .7); x.fill();
    x.shadowBlur = 0; x.fillStyle = "rgba(255,255,255,.35)"; x.beginPath(); x.ellipse(-.45, -.45, .2, .12, -.6, 0, TAU); x.fill();
    return c;
  }

  let roses = [], petals = [], lights = [], hearts = [], bokeh = [], sprites = {};
  const start0 = performance.now();

  function layoutGarden() {
    const u = clamp(W * .075, 40, 96);                       // base rose size
    sprites = {
      front: roseSprite(u * 1.0, 0), mid: roseSprite(u * .7, 0, 2), back: roseSprite(u * 1.25, 5, -2),
      pet: petalSprite(14, 22, 0), petBig: petalSprite(30, 46, 5), petFar: petalSprite(10, 16, 1.5),
      h1: heartSprite(26, "#ff3b6b"), h2: heartSprite(18, "#ff7aa8")
    };
    roses = [];
    const add = (nx, hy, kind, size, delay) => roses.push({ x: nx * W, hy: hy * H, kind, s: size, ph: rand(0, TAU), delay });
    add(.05, .86, "front", 1, .2); add(.95, .84, "front", 1, .3); add(.2, .93, "front", .86, .5); add(.8, .94, "front", .86, .6);
    [.34, .5, .66].forEach((n, i) => add(n, .965 + i % 2 * .01, "mid", .8, .8 + i * .15));
    [.12, .3, .45, .6, .75, .9].forEach((n, i) => add(n, .8 + (i % 3) * .035, "back", 1, 1 + i * .1));
    petals = Array.from({ length: Math.round(clamp(W / 18, 22, 60)) }, () => newPetal(true));
    lights = [0, 1, 2].map(i => {
      const n = Math.floor(W / 42) + 2, sag = 26 + i * 18, base = 6 + i * 22;
      return { sag, base, bulbs: Array.from({ length: n }, (_, k) => ({ t: k / (n - 1), c: Math.floor(Math.random() * 3), p: rand(0, TAU) })) };
    });
    hearts = Array.from({ length: 12 }, () => ({ x: Math.random(), y: Math.random(), s: rand(.5, 1.1), v: rand(.015, .04), p: rand(0, TAU), big: Math.random() < .5 }));
    bokeh = Array.from({ length: 16 }, () => ({ x: Math.random(), y: Math.random(), r: rand(24, 80), v: rand(.002, .008), p: rand(0, TAU), k: Math.floor(Math.random() * dotSprites.length) }));
  }
  function newPetal(init) {
    const z = Math.random();
    return { x: Math.random() * W, y: init ? Math.random() * H : -30, z, s: z < .12 ? "petBig" : z < .4 ? "petFar" : "pet",
      vy: z < .12 ? rand(40, 70) : rand(30, 70), sw: rand(.5, 1.6), ph: rand(0, TAU), rot: rand(0, TAU), vr: rand(-1.4, 1.4), amp: rand(20, 70) };
  }

  function drawStem(x0, y0, x1, y1, sway, alpha, lw) {
    g.strokeStyle = "#1c6b3a"; g.globalAlpha = alpha; g.lineWidth = lw; g.lineCap = "round";
    const cx = (x0 + x1) / 2 + sway * 40;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, (y0 + y1) / 2, x1, y1); g.stroke();
    g.fillStyle = "#2a8a4c";
    for (const f of [.45, .72]) {              // leaves
      const lx = (1 - f) * (1 - f) * x0 + 2 * f * (1 - f) * cx + f * f * x1, ly = (1 - f) * (1 - f) * y0 + 2 * f * (1 - f) * ((y0 + y1) / 2) + f * f * y1;
      const d = f > .5 ? 1 : -1;
      g.save(); g.translate(lx, ly); g.rotate(d * .9 + sway);
      g.beginPath(); g.ellipse(d * 16, 0, 17, 6, 0, 0, TAU); g.fill(); g.restore();
    }
  }
  const easeBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

  function drawGarden(t, dt) {
    const vis = clamp((scrollY - H * .35) / (H * .45));
    gc.style.opacity = vis.toFixed(3);
    if (vis <= 0.01) return;
    g.clearRect(0, 0, W, H);
    const sec = (performance.now() - start0) / 1000;
    const bloomT = Math.max(0, (scrollY > H * .3 ? sec : 0));

    // dreamy background lighting
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    let bg = g.createRadialGradient(W * .5, H * .35, 0, W * .5, H * .35, Math.max(W, H) * .8);
    bg.addColorStop(0, "rgba(90,20,70,.50)"); bg.addColorStop(.5, "rgba(35,10,60,.55)"); bg.addColorStop(1, "rgba(3,3,8,.82)");
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    // bokeh (depth-of-field lights)
    g.globalCompositeOperation = "lighter";
    for (const b of bokeh) {
      b.y -= b.v * dt; if (b.y < -.1) b.y = 1.1;
      g.globalAlpha = .12 + .08 * Math.sin(t / 1500 + b.p);
      g.drawImage(dotSprites[b.k], b.x * W + Math.sin(t / 3000 + b.p) * 20 - b.r, b.y * H - b.r, b.r * 2, b.r * 2);
    }

    // back (blurred) roses
    g.globalCompositeOperation = "source-over";
    const bloom = (r) => clamp((bloomT - r.delay) / 1.6);
    for (const r of roses.filter(r => r.kind === "back")) drawRose(r, t, bloom(r), .55);

    // fairy lights
    g.globalCompositeOperation = "lighter";
    const cols = [5, 1, 6];
    for (const L of lights) {
      g.strokeStyle = "rgba(255,220,160,.22)"; g.globalAlpha = 1; g.lineWidth = 1; g.beginPath();
      for (let i = 0; i <= 40; i++) { const u = i / 40; const y = L.base + Math.sin(u * Math.PI) * L.sag * (1 + Math.sin(t / 4000 + L.sag) * .04); i ? g.lineTo(u * W, y) : g.moveTo(0, y); }
      g.stroke();
      for (const b of L.bulbs) {
        const y = L.base + Math.sin(b.t * Math.PI) * L.sag * (1 + Math.sin(t / 4000 + L.sag) * .04);
        const tw = .55 + .45 * Math.sin(t / 420 + b.p);
        g.globalAlpha = .35 + tw * .65;
        const R = 11 + tw * 5;
        g.drawImage(dotSprites[cols[b.c]], b.t * W - R, y + 4 - R, R * 2, R * 2);
      }
    }

    // floating glowing hearts
    for (const h of hearts) {
      h.y -= h.v * dt; if (h.y < -.1) { h.y = 1.1; h.x = Math.random(); }
      const sp = h.big ? sprites.h1 : sprites.h2, S = sp.width * h.s * .6;
      g.globalAlpha = .55 * Math.sin(clamp(h.y, 0, 1) * Math.PI);
      g.drawImage(sp, h.x * W + Math.sin(t / 1200 + h.p) * 24 - S / 2, h.y * H - S / 2, S, S);
    }

    // mid + front roses with stems
    g.globalCompositeOperation = "source-over";
    for (const r of roses.filter(r => r.kind === "mid")) drawRose(r, t, bloom(r), 1);
    for (const r of roses.filter(r => r.kind === "front")) drawRose(r, t, bloom(r), 1);

    // petals (far = small, near = big and blurred for depth of field)
    for (const p of petals) {
      p.y += p.vy * dt * (p.s === "petBig" ? 1.25 : 1);
      p.x += Math.sin(t / 1000 * p.sw + p.ph) * p.amp * dt * .6;
      p.rot += p.vr * dt;
      if (p.y > H + 40) Object.assign(p, newPetal(false));
      const sp = sprites[p.s];
      g.globalAlpha = (p.s === "petFar" ? .55 : p.s === "petBig" ? .75 : .9) * vis;
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, .35 + .65 * Math.abs(Math.cos(p.rot * .7 + p.ph)));
      g.drawImage(sp, -sp.width / 2, -sp.height / 2); g.restore();
    }
    g.globalAlpha = 1;
  }

  function drawRose(r, t, b, alpha) {
    if (b <= 0) return;
    const sp = sprites[r.kind], sway = Math.sin(t / 1300 + r.ph) * .045;
    const hx = r.x + sway * 140, hy = r.hy + (1 - easeBack(b)) * 60;
    g.globalAlpha = alpha * Math.min(1, b * 2);
    drawStem(r.x - sway * 20, H + 10, hx, hy, sway, g.globalAlpha * (r.kind === "back" ? .5 : 1), r.kind === "front" ? 5 : 3);
    g.globalAlpha = alpha * Math.min(1, b * 2);
    const sc = easeBack(b) * r.s;
    g.save(); g.translate(hx, hy); g.rotate(sway * 1.3 + r.ph * .05); g.scale(sc, sc);
    g.drawImage(sp.c, -sp.S / 2, -sp.S / 2); g.restore();
  }

  /* =====================================================
     MUSIC (starts only after the visitor taps the button)
     Put your own song in /audio and set musicFile in config.js,
     otherwise a soft romantic melody is generated live.
     ===================================================== */
  const musicBtn = $("#musicBtn");
  const Music = { on: false, audio: null, ctx: null, timer: 0, next: 0, idx: 0, master: null };
  const CHORDS = [
    [130.81, 196.0, 246.94, 329.63, 392.0],   // Cmaj7
    [110.0, 164.81, 261.63, 329.63, 392.0],   // Am7
    [87.31, 130.81, 220.0, 261.63, 329.63],   // Fmaj7
    [98.0, 146.83, 246.94, 293.66, 392.0]     // G6
  ];
  function note(ctx, dest, f, t, dur, type, vol, attack, rel) {
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type; o.frequency.value = f; o.detune.value = rand(-6, 6);
    gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(vol, t + attack);
    gn.gain.setTargetAtTime(0, t + dur - rel, rel / 3);
    o.connect(gn); gn.connect(dest); o.start(t); o.stop(t + dur + .5);
  }
  function scheduleChord(t) {
    const ctx = Music.ctx, ch = CHORDS[Music.idx++ % CHORDS.length];
    ch.forEach(f => note(ctx, Music.master, f, t, 6.4, "triangle", .05, 1.8, 2.2));
    for (let i = 0; i < 8; i++) {
      const f = ch[(i * 2 + (i > 3 ? 1 : 0)) % ch.length] * 2;
      note(ctx, Music.master, f, t + i * .75, 1.8, "sine", .07, .01, 1.6);
    }
  }
  function startSynth() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    const ctx = Music.ctx = new AC();
    const master = Music.master = ctx.createGain(); master.gain.value = (C.musicVolume ?? .5) * .6;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1800;
    const dly = ctx.createDelay(1); dly.delayTime.value = .375;
    const fb = ctx.createGain(); fb.gain.value = .38; dly.connect(fb); fb.connect(dly);
    master.connect(lp); lp.connect(ctx.destination); lp.connect(dly); dly.connect(ctx.destination);
    Music.next = ctx.currentTime + .1;
    Music.timer = setInterval(() => { while (Music.next < ctx.currentTime + 1.2) { scheduleChord(Music.next); Music.next += 6; } }, 400);
    return true;
  }
  async function setMusic(on) {
    try {
      if (on) {
        if (C.musicFile) {
          if (!Music.audio) { Music.audio = new Audio(C.musicFile); Music.audio.loop = true; Music.audio.volume = C.musicVolume ?? .5; }
          await Music.audio.play();
        } else if (!Music.ctx) { if (!startSynth()) return; }
        else await Music.ctx.resume();
      } else {
        if (Music.audio) Music.audio.pause();
        if (Music.ctx) await Music.ctx.suspend();
      }
      Music.on = on;
    } catch (err) { console.warn("Music could not start:", err); Music.on = false; }
    musicBtn.setAttribute("aria-pressed", String(Music.on));
  }
  musicBtn.addEventListener("click", () => setMusic(!Music.on));

  /* ---------- fullscreen ---------- */
  const fsBtn = $("#fsBtn"), de = document.documentElement;
  if (!(de.requestFullscreen || de.webkitRequestFullscreen)) fsBtn.style.display = "none";
  fsBtn.addEventListener("click", () => {
    const on = document.fullscreenElement || document.webkitFullscreenElement;
    if (on) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (de.requestFullscreen || de.webkitRequestFullscreen).call(de).catch(() => {});
  });

  /* =====================================================
     ROMANTIC SURPRISE (heart burst + fireworks)
     ===================================================== */
  const sec = $("#surprise"), bc = $("#burst"), b = bc.getContext("2d");
  let sparks = [], burstUntil = 0, burstNext = 0;
  function sizeBurst() { bc.width = sec.clientWidth * DPR; bc.height = sec.clientHeight * DPR; b.setTransform(DPR, 0, 0, DPR, 0, 0); }
  function heartBurst(cx, cy, scale) {
    for (let i = 0; i < 90; i++) {
      const a = i / 90 * TAU, hx = 16 * Math.pow(Math.sin(a), 3), hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
      sparks.push({ x: cx, y: cy, vx: hx * scale * .6, vy: hy * scale * .6, life: 1, d: rand(.35, .55), c: i % 2 ? "#ff4fa3" : "#ff2e63", r: rand(2, 4) });
    }
  }
  function firework(cx, cy) {
    const col = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    for (let i = 0; i < 46; i++) { const a = rand(0, TAU), v = rand(40, 200); sparks.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, d: rand(.5, .9), c: col, r: rand(1.5, 3.2), g: 110 }); }
  }
  function drawBurst(t, dt) {
    if (!sparks.length && t > burstUntil) return;
    const w = sec.clientWidth, h = sec.clientHeight;
    b.clearRect(0, 0, w, h); b.globalCompositeOperation = "lighter";
    if (t < burstUntil && t > burstNext) { burstNext = t + rand(350, 700); firework(rand(w * .1, w * .9), rand(h * .12, h * .6)); }
    sparks = sparks.filter(s => s.life > 0);
    for (const s of sparks) {
      s.vy += (s.g || 40) * dt; s.vx *= .985; s.x += s.vx * dt * 3.2; s.y += s.vy * dt * 3.2; s.life -= s.d * dt;
      b.globalAlpha = clamp(s.life); b.fillStyle = s.c; b.beginPath(); b.arc(s.x, s.y, s.r * clamp(s.life + .3), 0, TAU); b.fill();
    }
    b.globalAlpha = 1;
  }
  $("#surpriseBtn").addEventListener("click", () => {
    sec.classList.add("open");
    $("#secretMsg").textContent = C.surpriseMessage || "Every rose in this garden grew for you.";
    sizeBurst();
    const w = sec.clientWidth, h = sec.clientHeight;
    heartBurst(w / 2, h * .42, Math.min(w, 700) / 40);
    burstUntil = performance.now() + 9000; burstNext = performance.now() + 700;
    requestAnimationFrame(() => $("#secretTitle").classList.add("in"));
  });
  addEventListener("resize", () => { resize(); sizeBurst(); });

  /* ---------- the one animation loop ---------- */
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    drawFX(now, dt);
    drawGarden(now, dt);
    drawBurst(now, dt);
    updateTilt();
    updateCursor();
    requestAnimationFrame(loop);
  }

  resize();
  sizeBurst();
  playIntro();
  requestAnimationFrame(loop);

  // photo safety net: tell the console (and keep the page alive) if the path is wrong
  const photo = $("#mainPhoto");
  photo.addEventListener("error", () => {
    console.error("Photo not found at images/photo.jpg - put your photo there.");
    if (typeof PHOTO_DATA !== "undefined") photo.src = PHOTO_DATA;   // fall back to the embedded copy
  });
})();
