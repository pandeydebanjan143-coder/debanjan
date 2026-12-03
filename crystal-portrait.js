/* =====================================================
   CRYSTAL PORTRAIT  -  crystal-portrait.js
   Turns your photo (PHOTO_DATA from photo.js) into a living, romantic ASCII portrait.
   Crystals fly in, land and become letters of "ILOVEYOU" and hearts.
   Used by index.html (inside the portal frame) and ascii-portrait.html (full screen).
   ===================================================== */
(() => {
  "use strict";
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

  // ---- easy settings ----
  const SOFT = ".,:;".split("");                  // shadows
  const WORD = "ILOVEYOU".split("");              // lights are made of this word
  const GLYPHS = [...SOFT, ...WORD, "♥"];    // + a heart
  const HEART = GLYPHS.length - 1;
  const TINTS = ["#fff1f6", "#ff86b1", "#b83a96"]; // light -> mid -> shadow (white-pink, rose, magenta)
  const INTRO = 6.0, FLIGHT = 1.2;

  class CrystalPortrait {
    constructor(canvas, opt = {}) {
      this.cv = canvas; this.ctx = canvas.getContext("2d");
      this.DPR = Math.min(window.devicePixelRatio || 1, 2);
      this.size = opt.size || 5;           // character width in px (smaller = more detail)
      this.zoom = opt.zoom !== false;      // slow camera push-in
      this.zoomTo = opt.zoomTo || 1.34;
      this.tints = opt.tints || TINTS;
      this.t0 = performance.now();
      this.mouse = { x: -9999, y: -9999 };
      this.cells = []; this.atlas = []; this.ready = false;
      this.makeCrystals();
      this.img = new Image();
      this.img.onload = () => { this.build(); this.ready = true; };
      this.img.src = opt.src || PHOTO_DATA;

      addEventListener("pointermove", e => {
        const r = this.cv.getBoundingClientRect();
        if (!r.width) return;
        this.mouse.x = (e.clientX - r.left) * (this.W / r.width);
        this.mouse.y = (e.clientY - r.top) * (this.H / r.height);
      }, { passive: true });
      document.addEventListener("pointerleave", () => { this.mouse.x = this.mouse.y = -9999; });
      if (window.ResizeObserver) new ResizeObserver(() => this.ready && this.build(true)).observe(canvas);
      requestAnimationFrame(t => this.frame(t));
    }

    start(delaySeconds = 0) { this.t0 = performance.now() + delaySeconds * 1000; }
    finish() { this.t0 = performance.now() - (INTRO + 2) * 1000; }
    setSize(s) { this.size = s; this.ready && this.build(true); }
    setTints(t) { this.tints = t; this.makeAtlas(); }

    makeAtlas() {
      this.atlas = [];
      this.tints.forEach(col => {
        this.atlas.push(GLYPHS.map(chr => {
          const c = document.createElement("canvas"), D = this.DPR;
          c.width = Math.ceil(this.cw * D); c.height = Math.ceil(this.ch * D);
          const x = c.getContext("2d");
          x.fillStyle = col; x.textAlign = "center"; x.textBaseline = "middle";
          if (chr === "♥") { x.shadowColor = col; x.shadowBlur = 4 * D; }
          x.font = `bold ${Math.round(this.ch * D * (chr === "♥" ? 0.8 : 0.9))}px "Courier New", Consolas, monospace`;
          x.fillText(chr, c.width / 2, c.height / 2 + c.height * 0.04);
          return c;
        }));
      });
    }

    makeCrystals() {
      const tints = [["#ffffff", "#ffd1e6"], ["#fff6fb", "#ff9cc4"], ["#ffffff", "#ffe2a8"], ["#f3fbff", "#a9e4ff"]];
      this.crystals = tints.map(([a, b]) => {
        const S = 40, c = document.createElement("canvas"); c.width = c.height = S;
        const x = c.getContext("2d"); x.translate(S / 2, S / 2);
        const glow = x.createRadialGradient(0, 0, 2, 0, 0, S / 2);
        glow.addColorStop(0, "rgba(255,170,210,.6)"); glow.addColorStop(1, "rgba(255,170,210,0)");
        x.fillStyle = glow; x.fillRect(-S / 2, -S / 2, S, S);
        const P = [[0, -15], [9, 0], [0, 15], [-9, 0]], shade = ["#ffffff", b, a, "#e59ac0"];
        for (let i = 0; i < 4; i++) {
          x.fillStyle = shade[i]; x.beginPath(); x.moveTo(0, 0); x.lineTo(P[i][0], P[i][1]); x.lineTo(P[(i + 1) % 4][0], P[(i + 1) % 4][1]); x.closePath(); x.fill();
        }
        x.strokeStyle = "rgba(255,255,255,.95)"; x.lineWidth = 1; x.beginPath();
        x.moveTo(0, -15); x.lineTo(9, 0); x.lineTo(0, 15); x.lineTo(-9, 0); x.closePath(); x.stroke();
        return c;
      });
    }

    build(keepTime) {
      const cv = this.cv, img = this.img, D = this.DPR;
      const W = this.W = cv.clientWidth, H = this.H = cv.clientHeight;
      if (!W || !H) return;
      cv.width = Math.round(W * D); cv.height = Math.round(H * D);
      const aspect = img.width / img.height;                      // whole photo, never stretched or cropped
      const dh = this.dh = Math.min(H, W / aspect), dw = this.dw = dh * aspect;
      const ox = this.ox = (W - dw) / 2, oy = this.oy = (H - dh) / 2;
      const cols = Math.max(20, Math.floor(dw / this.size));
      this.cw = dw / cols;
      const rows = Math.max(20, Math.floor(dh / (this.cw * 1.7)));
      this.ch = dh / rows;
      this.makeAtlas();

      const s = document.createElement("canvas"); s.width = cols; s.height = rows;
      const sx = s.getContext("2d", { willReadFrequently: true });
      sx.drawImage(img, 0, 0, cols, rows);
      const px = sx.getImageData(0, 0, cols, rows).data;
      const L = new Float32Array(cols * rows), B = new Float32Array(cols * rows);
      for (let i = 0; i < L.length; i++) L[i] = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {   // local contrast: eyes, lips and hair pop
        let sum = 0, n = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < cols && yy < rows) { sum += L[yy * cols + xx]; n++; }
        }
        B[y * cols + x] = sum / n;
      }
      const sorted = Float32Array.from(L).sort();
      const p97 = Math.max(0.25, sorted[Math.floor(sorted.length * 0.97)]);   // auto-levels for dark photos

      const diag = Math.hypot(W, H), cells = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (L[i] < 0.03) continue;                                 // pure black background stays empty
        let v = Math.pow(clamp(L[i] / p97), 0.45) + (L[i] - B[i]) * 1.6 / p97;
        v = clamp(v);
        if (v < 0.2) continue;
        let g;
        if (v < 0.42) g = Math.min(3, Math.floor(v / 0.42 * 4));   // soft marks in the shadows
        else g = 4 + (x % WORD.length);                            // I L O V E Y O U along each row
        if (v > 0.9 && Math.random() < 0.16) g = HEART;
        const tx = ox + (x + 0.5) * this.cw, ty = oy + (y + 0.5) * this.ch, a = rand(0, TAU), far = rand(0.3, 0.8) * diag;
        cells.push({
          x: tx, y: ty, v, g, tint: v > 0.62 ? 0 : v > 0.38 ? 1 : 2, a: clamp(0.38 + 0.8 * Math.pow(v, 1.2)),
          sx: tx + Math.cos(a) * far, sy: ty + Math.sin(a) * far - H * 0.2,
          d: (y / rows) * (INTRO - FLIGHT - 0.4) + rand(0, 0.4), ph: rand(0, 1000), k: Math.floor(Math.random() * 4)
        });
      }
      this.cells = cells;
      if (keepTime) this.finish();
    }

    frame(now) {
      requestAnimationFrame(t => this.frame(t));
      if (!this.ready || !this.W) return;
      const r = this.cv.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;            // off screen: save power
      const { ctx, W, H, cw, ch, DPR, atlas, crystals, mouse } = this;
      const t = (now - this.t0) / 1000;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
      if (t < 0) return;

      const live = clamp((t - INTRO) / 9);
      const z = (this.zoom ? 1 + (this.zoomTo - 1) * smooth(live) : 1) + Math.sin(t * 0.6) * 0.004 * live;
      const fx = this.ox + this.dw * 0.58, fy = this.oy + this.dh * 0.42;   // the face
      ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-fx, -fy);
      const mx = (mouse.x - fx) / z + fx, my = (mouse.y - fy) / z + fy;
      const R = Math.max(60, Math.min(W, H) * 0.16), R2 = R * R;
      const sweep = this.oy - 40 + ((t * 120) % (this.dh + 200));

      for (const c of this.cells) {
        const p = clamp((t - c.d) / FLIGHT);
        if (p <= 0) continue;
        if (p < 1) {                                               // crystal flies in, then becomes a letter
          const e = 1 - Math.pow(1 - p, 3);
          const x = c.sx + (c.x - c.sx) * e, y = c.sy + (c.y - c.sy) * e;
          const glyph = smooth((p - 0.72) / 0.28);
          const S = cw * (2.4 - 0.9 * e) * (1 + Math.sin(t * 14 + c.ph) * 0.12);
          ctx.globalAlpha = Math.min(1, p * 4) * (1 - glyph);
          ctx.drawImage(crystals[c.k], x - S / 2, y - S / 2, S, S);
          if (glyph > 0) { ctx.globalAlpha = glyph * c.a; ctx.drawImage(atlas[c.tint][c.g], x - cw / 2, y - ch / 2, cw, ch); }
          continue;
        }
        let x = c.x, y = c.y, a = c.a, g = c.g, tint = c.tint;
        const w = Math.sin(t * 1.7 + c.ph);
        if (w > 0.95) g = g >= 4 && g < HEART ? 4 + ((g - 4 + 1) % WORD.length) : g;   // letters shimmer to their neighbour
        const ds = Math.abs(y - sweep);
        if (ds < 34) { a = Math.min(1, a + (1 - ds / 34) * 0.5); tint = Math.max(0, tint - 1); }   // light sweep
        const dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
        let near = 0;
        if (d2 < R2) {
          const d = Math.sqrt(d2) || 1; near = 1 - d / R;
          x += (dx / d) * near * near * 14; y += (dy / d) * near * near * 14;
          a = Math.min(1, a + near * 0.6); tint = 0;
        }
        ctx.globalAlpha = a * (0.93 + 0.07 * Math.sin(t * 2 + c.ph));
        ctx.drawImage(atlas[tint][g], x - cw / 2, y - ch / 2, cw, ch);
        const tw = Math.sin(t * 0.9 + c.ph * 7);
        if (near > 0.3 || tw > 0.992) {                           // crystal glints near the cursor + random twinkles
          const S = cw * (near > 0.3 ? 1.9 : 2.6);
          ctx.globalAlpha = near > 0.3 ? near * 0.85 : (tw - 0.992) / 0.008;
          ctx.drawImage(crystals[c.k], x - S / 2, y - S / 2, S, S);
        }
      }
      ctx.globalAlpha = 1;
    }
  }
  window.CrystalPortrait = CrystalPortrait;
})();
