/* Full-screen page for the crystal portrait. The portrait itself lives in crystal-portrait.js */
(() => {
  const $ = id => document.getElementById(id);
  const size = innerWidth < 600 ? 3.5 : 4.5;
  const portrait = new CrystalPortrait($("c"), { size, zoom: true });
  portrait.start(0.3);

  const mix = (hex, to, k) => {
    const n = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const a = n(hex), b = n(to);
    return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, "0")).join("");
  };
  $("detail").value = 15 - size;
  $("detail").oninput = e => portrait.setSize(15 - +e.target.value);
  $("color").oninput = e => portrait.setTints([mix(e.target.value, "#ffffff", .75), e.target.value, mix(e.target.value, "#000000", .45)]);
  $("zoom").onclick = e => { portrait.zoom = !portrait.zoom; e.currentTarget.setAttribute("aria-pressed", portrait.zoom); };
  $("replay").onclick = () => portrait.start(0.2);
  const de = document.documentElement;
  if (!(de.requestFullscreen || de.webkitRequestFullscreen)) $("fs").style.display = "none";
  $("fs").onclick = () => {
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (de.requestFullscreen || de.webkitRequestFullscreen).call(de).catch(() => {});
  };
})();
