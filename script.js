const canvas = document.getElementById("art");
const ctx = canvas.getContext("2d");
const $ = id => document.getElementById(id);
const art = document.createElement("canvas");   // finished still portrait
const actx = art.getContext("2d");
const shine = document.createElement("canvas"); // moving light
const shx = shine.getContext("2d");
const SCALE = 2; // output resolution multiplier

let img = new Image();
let columns = CONFIG.columns;
let color = CONFIG.color;
let frame = 0;

$("title").textContent = CONFIG.title;
$("footer").textContent = CONFIG.footer;
$("detail").value = columns;
$("color").value = color;

function draw(animate) {
  cancelAnimationFrame(frame);
  const W = canvas.width = img.width * SCALE;
  const H = canvas.height = img.height * SCALE;
  const cellW = W / columns;
  const fontSize = cellW / 0.6;          // monospace letters are ~0.6 wide
  const cellH = fontSize * 0.82;
  const rows = Math.ceil(H / cellH);

  // layer 1: solid white letters covering the whole picture
  const layer = document.createElement("canvas");
  layer.width = W;
  layer.height = H;
  const l = layer.getContext("2d");
  l.font = `bold ${fontSize}px "Courier New", Consolas, monospace`;
  l.textBaseline = "top";
  l.fillStyle = "#fff";
  const text = (CONFIG.text || "iloveyou").toUpperCase();
  const line = text.repeat(Math.ceil(columns / text.length) + 2);

  for (let y = 0; y < rows; y++) {
    const start = (y * columns) % text.length;
    const part = line.slice(start, start + columns);
    for (let x = 0; x < columns; x++) l.fillText(part[x], x * cellW, y * cellH);
  }

  // layer 2: the photo shows only inside the letters
  l.globalCompositeOperation = "source-in";
  l.filter = `grayscale(1) brightness(${CONFIG.brightness})`;
  l.drawImage(img, 0, 0, W, H);

  // finished portrait
  art.width = shine.width = W;
  art.height = shine.height = H;
  actx.fillStyle = "#000";
  actx.fillRect(0, 0, W, H);
  actx.drawImage(layer, 0, 0);
  actx.globalCompositeOperation = "lighter";
  actx.globalAlpha = CONFIG.softPhoto;
  actx.filter = "grayscale(1)";
  actx.drawImage(img, 0, 0, W, H);
  actx.filter = "none";
  actx.globalAlpha = 1;
  actx.globalCompositeOperation = "multiply";
  actx.fillStyle = color;
  actx.fillRect(0, 0, W, H);

  startAnimation(animate, cellW, cellH);
}

// cut the portrait into word-sized pieces that can fly into place
function makeTiles(cellW, cellH) {
  const W = art.width, H = art.height;
  const tw = cellW * CONFIG.text.length;
  const nx = Math.ceil(W / tw), ny = Math.ceil(H / cellH);
  const probe = document.createElement("canvas");
  probe.width = nx;
  probe.height = ny;
  const p = probe.getContext("2d", { willReadFrequently: true });
  p.drawImage(art, 0, 0, W / tw, H / cellH);
  const px = p.getImageData(0, 0, nx, ny).data;
  const tiles = [];
  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      const i = (y * nx + x) * 4;
      if (px[i] + px[i + 1] + px[i + 2] < 6) continue; // empty black area
      const angle = Math.random() * Math.PI * 2;
      const far = (0.4 + Math.random() * 0.6) * Math.max(W, H);
      tiles.push({
        x: x * tw, y: y * cellH, w: tw, h: cellH,
        fromX: W / 2 + Math.cos(angle) * far,
        fromY: H / 2 + Math.sin(angle) * far,
        delay: (y / ny) * 0.5 + Math.random() * 0.2
      });
    }
  }
  return tiles;
}

function drawHeart(x, y, size, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = CONFIG.heartColor;
  ctx.beginPath();
  ctx.moveTo(0, 0.35);
  ctx.bezierCurveTo(-1, -0.3, -0.5, -1, 0, -0.45);
  ctx.bezierCurveTo(0.5, -1, 1, -0.3, 0, 0.35);
  ctx.fill();
  ctx.restore();
}

function startAnimation(animate, cellW, cellH) {
  const W = canvas.width, H = canvas.height;
  const tiles = animate ? makeTiles(cellW, cellH) : [];
  const duration = animate ? CONFIG.assembleSeconds * 1000 : 0;
  const hearts = Array.from({ length: CONFIG.hearts }, () => ({
    x: Math.random(), y: Math.random(),
    size: (10 + Math.random() * 22) * SCALE,
    speed: 0.02 + Math.random() * 0.04,
    phase: Math.random() * 6
  }));
  const started = performance.now();

  function step(now) {
    const time = now - started;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);

    if (time < duration) {
      // stage 1: words fly in and build the face
      const t = time / duration;
      for (const k of tiles) {
        const p = Math.min(1, Math.max(0, (t - k.delay) / 0.3));
        if (p === 0) continue;
        const e = 1 - Math.pow(1 - p, 3); // ease out
        ctx.globalAlpha = e;
        ctx.drawImage(art, k.x, k.y, k.w, k.h,
          k.fromX + (k.x - k.fromX) * e, k.fromY + (k.y - k.fromY) * e, k.w, k.h);
      }
      ctx.globalAlpha = 1;
    } else {
      // stage 2: portrait, light sweep and floating hearts
      const alive = time - duration;
      ctx.drawImage(art, 0, 0);

      const cycle = (alive % (CONFIG.shineSeconds * 1000)) / (CONFIG.shineSeconds * 1000);
      const sx = -W * 0.5 + cycle * W * 2;
      const g = shx.createLinearGradient(sx - W * 0.25, 0, sx + W * 0.25, H * 0.15);
      g.addColorStop(0, "#000");
      g.addColorStop(0.5, CONFIG.shineColor);
      g.addColorStop(1, "#000");
      shx.globalCompositeOperation = "source-over";
      shx.drawImage(art, 0, 0);
      shx.globalCompositeOperation = "multiply"; // light only touches the words
      shx.fillStyle = g;
      shx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(shine, 0, 0);
      ctx.globalCompositeOperation = "source-over";

      const fade = Math.min(1, alive / 1500);
      for (const h of hearts) {
        const rise = (((h.y - alive / 1000 * h.speed) % 1) + 1) % 1;
        const x = h.x * W + Math.sin(alive / 900 + h.phase) * 20 * SCALE;
        drawHeart(x, rise * H, h.size, 0.7 * fade * Math.sin(rise * Math.PI));
      }
    }
    frame = requestAnimationFrame(step);
  }
  frame = requestAnimationFrame(step);
}

// the word portrait starts building when you scroll to it
let imgReady = false, portraitSeen = false;
function startPortrait() {
  if (imgReady && portraitSeen) draw(CONFIG.animate);
}
img.onload = () => {
  if (portraitSeen && imgReady) { draw(false); return; } // detail slider / new photo
  imgReady = true;
  startPortrait();
};
new IntersectionObserver((entries, obs) => {
  if (entries[0].isIntersecting) { portraitSeen = true; obs.disconnect(); startPortrait(); }
}, { threshold: 0.25 }).observe(canvas);
img.src = PHOTO_DATA;

$("detail").oninput = e => { columns = +e.target.value; draw(false); };
$("color").oninput = e => { color = e.target.value; draw(false); };
$("replay").onclick = () => draw(true);
$("file").onchange = e => {
  const f = e.target.files[0];
  if (f) img.src = URL.createObjectURL(f);
};
$("save").onclick = () => {
  const a = document.createElement("a");
  a.download = "iloveyou-portrait.png";
  a.href = art.toDataURL("image/png");
  a.click();
};
