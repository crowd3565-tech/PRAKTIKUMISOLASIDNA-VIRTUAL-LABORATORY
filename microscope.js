/* Mikroskop cahaya virtual: pengamatan jaringan perikarp buah tomat (squash/sayatan tipis).
   Satuan dunia = mikrometer (µm). Ukuran sel, inti, dan kromoplas mengikuti skala nyata:
   sel perikarp ±150–350 µm, sel epidermis ±25–45 µm, inti ±15–22 µm, kromoplas ±2–8 µm.
   Fokus & cahaya diatur lewat filter CSS (cepat); gambar digambar ulang hanya saat lensa/geser/pewarnaan berubah. */
(function(){
'use strict';
const R = window.REAL = window.REAL || {};
const WORLD = 6000;                         // luas preparat 6 × 6 mm
const PAD = 1.5;                            // kanvas 1,5× bidang pandang agar bisa digeser tanpa gambar ulang
const OBJ = { 4: { fov: 4500, k: .32, t: 58.0, ring: '#d9363e', na: '0,10' }, 10: { fov: 1800, k: .85, t: 58.4, ring: '#e8b923', na: '0,25' }, 40: { fov: 450, k: 3.1, t: 58.9, ring: '#3f9be0', na: '0,65' } };
const BAR = { 4: 1000, 10: 500, 40: 100 };  // panjang garis skala okuler (µm)

function lcg(s){ return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/* ---------- jaringan: titik pusat sel (epidermis kecil di tepi atas, perikarp besar di dalam) ---------- */
let TISSUE = null;
function spacing(y){ return y < 300 ? 36 : y < 900 ? 36 + (y - 300) / 600 * 170 : 206 + Math.min(110, (y - 900) / 2200 * 110); }
function buildTissue(){
  const r = lcg(20251), seeds = [];
  let y = 6, row = 0;
  while (y < WORLD + 300){ const s = spacing(y);
    for (let x = (row % 2 ? s / 2 : 0) - s; x < WORLD + s; x += s) seeds.push({ x: x + (r() - .5) * s * .45, y: y + (r() - .5) * s * .35, s });
    y += s * .86; row++; }
  // bucket untuk mencari tetangga
  const B = 420, grid = new Map(), key = (i, j) => i + ',' + j;
  seeds.forEach((p, i) => { const k = key(Math.floor(p.x / B), Math.floor(p.y / B)); (grid.get(k) || grid.set(k, []).get(k)).push(i); });
  const cells = [];
  seeds.forEach((p, idx) => {
    if (p.x < -40 || p.x > WORLD + 40 || p.y > WORLD + 40) return;
    let poly = [[p.x - p.s * 1.6, p.y - p.s * 1.6], [p.x + p.s * 1.6, p.y - p.s * 1.6], [p.x + p.s * 1.6, p.y + p.s * 1.6], [p.x - p.s * 1.6, p.y + p.s * 1.6]];
    if (p.y < 30) poly = poly.map(([a, b]) => [a, Math.max(b, 0)]);
    const bi = Math.floor(p.x / B), bj = Math.floor(p.y / B);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++){
      const L = grid.get(key(bi + di, bj + dj)); if (!L) continue;
      for (const j of L){ if (j === idx) continue; const q = seeds[j], dx = q.x - p.x, dy = q.y - p.y; if (dx * dx + dy * dy > (p.s * 2.4) ** 2) continue;
        // potong poligon dengan garis bagi tegak lurus p–q (sisi yang dekat p dipertahankan)
        const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, out = [];
        for (let k = 0; k < poly.length; k++){
          const A = poly[k], C = poly[(k + 1) % poly.length], da = (A[0] - mx) * dx + (A[1] - my) * dy, dc = (C[0] - mx) * dx + (C[1] - my) * dy;
          if (da <= 0) out.push(A);
          if ((da <= 0) !== (dc <= 0)){ const t = da / (da - dc); out.push([A[0] + (C[0] - A[0]) * t, A[1] + (C[1] - A[1]) * t]); }
        }
        poly = out; if (poly.length < 3) break; }
    }
    if (poly.length < 3) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, cx = 0, cy = 0, area = 0;
    poly.forEach(([a, b]) => { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a); y1 = Math.max(y1, b); cx += a; cy += b; });
    cx /= poly.length; cy /= poly.length;
    for (let k = 0; k < poly.length; k++){ const A = poly[k], C = poly[(k + 1) % poly.length]; area += A[0] * C[1] - C[0] * A[1]; } area = Math.abs(area) / 2;
    const rr = lcg(idx * 7919 + 13), epi = p.y < 300, rad = Math.sqrt(area / Math.PI);
    // inti menempel di dekat dinding (vakuola besar mendorongnya ke tepi) — kecuali sel epidermis
    const na = rr() * Math.PI * 2, nd = epi ? rad * .1 : rad * (.42 + rr() * .22), nr = epi ? Math.min(7, rad * .32) : 7.5 + rr() * 3.5;
    const nuc = { x: cx + Math.cos(na) * nd, y: cy + Math.sin(na) * nd, rx: nr * (1 + rr() * .25), ry: nr * (.8 + rr() * .15), a: rr() * 3 };
    // kromoplas: di sitoplasma tepi (dekat dinding) dan mengumpul di sekitar inti
    const n = Math.min(700, Math.round(area / (epi ? 120 : 140))), chr = [];
    for (let k = 0; k < n; k++){
      let x, y;
      if (rr() < .35){ const a = rr() * 7, d = nr * (1.2 + rr() * 2.2); x = nuc.x + Math.cos(a) * d; y = nuc.y + Math.sin(a) * d; }
      else { const e = poly[(rr() * poly.length) | 0], f = poly[(rr() * poly.length) | 0], t = rr(); const wx = e[0] + (f[0] - e[0]) * t, wy = e[1] + (f[1] - e[1]) * t, inset = .78 + rr() * .17; x = cx + (wx - cx) * inset; y = cy + (wy - cy) * inset; }
      chr.push({ x, y, l: 2.2 + rr() * 5.5, w: 1 + rr() * 1.3, a: rr() * 3.14, c: rr() });
    }
    const strands = epi ? [] : Array.from({ length: 2 + (rr() * 3 | 0) }, () => { const e = poly[(rr() * poly.length) | 0]; return [e[0] + (cx - e[0]) * .05, e[1] + (cy - e[1]) * .05, (rr() - .5) * rad * .6]; });
    cells.push({ poly, x0, y0, x1, y1, cx, cy, area, epi, nuc, chr, strands, tint: rr(), torn: !epi && rr() < .05 });
  });
  const rb = lcg(77);
  const bubbles = [[2350, 3300, 210], [4300, 1500, 120], [1200, 4700, 90], [3600, 4300, 60], [3150, 2150, 34]].map(([x, y, r]) => ({ x, y, r }));
  const dust = Array.from({ length: 26 }, () => ({ x: rb() * WORLD, y: rb() * WORLD, r: 3 + rb() * 9, a: rb() * 3, k: rb() }));
  TISSUE = { cells, bubbles, dust };
}

/* ---------- menggambar bidang pandang ---------- */
function drawField(cv, st){
  const N = cv.width, x = cv.getContext('2d');
  const g = x.createRadialGradient(N / 2, N / 2, N * .05, N / 2, N / 2, N * .62);
  g.addColorStop(0, '#fbf7ef'); g.addColorStop(.7, '#f1e9dc'); g.addColorStop(1, '#ddd1bf');
  x.fillStyle = g; x.fillRect(0, 0, N, N);
  if (!st.slide){ return; }
  if (!TISSUE) buildTissue();
  const sc = N / (OBJ[st.obj].fov * PAD), ox = st.cx - N / 2 / sc, oy = st.cy - N / 2 / sc;
  const X = v => (v - ox) * sc, Y = v => (v - oy) * sc, vx0 = ox, vy0 = oy, vx1 = ox + N / sc, vy1 = oy + N / sc;
  const stain = st.stain;
  // luar preparat (di atas tepi kulit buah) = media pemasang bening
  // kutikula kekuningan di tepi kulit
  if (vy0 < 20){ const yy = Y(0); x.fillStyle = 'rgba(226,170,70,.55)'; x.fillRect(0, yy - 12 * sc, N, 14 * sc); x.fillStyle = 'rgba(190,120,40,.35)'; x.fillRect(0, yy - 12 * sc, N, 3 * sc); }
  const path = c => { const P = c.poly, n = P.length; x.beginPath();
    for (let k = 0; k < n; k++){ const A = P[k], B = P[(k + 1) % n], mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2; if (k === 0) x.moveTo(X(mx), Y(my)); else x.quadraticCurveTo(X(A[0]), Y(A[1]), X(mx), Y(my)); }
    const A = P[0], B = P[1 % n]; x.quadraticCurveTo(X(A[0]), Y(A[1]), X((A[0] + B[0]) / 2), Y((A[1] + B[1]) / 2)); x.closePath(); };
  const vis = TISSUE.cells.filter(c => c.x1 > vx0 && c.x0 < vx1 && c.y1 > vy0 && c.y0 < vy1);
  // 1) isi sel: vakuola hampir bening, sitoplasma tepi sedikit jingga
  for (const c of vis){
    path(c);
    x.fillStyle = stain ? `rgba(150,175,225,${.14 + c.tint * .08})` : `rgba(250,${178 + c.tint * 22 | 0},${150 + c.tint * 22 | 0},${c.epi ? .5 : .28 + c.tint * .12})`;
    x.fill();
    x.save(); path(c); x.clip();
    x.lineWidth = Math.max(1, (c.epi ? 4 : 9) * sc); x.strokeStyle = stain ? 'rgba(120,150,215,.3)' : 'rgba(236,150,110,.28)'; x.stroke();
    // benang sitoplasma melintasi vakuola
    if (sc > .25) for (const [sx, sy, bend] of c.strands){ x.beginPath(); x.moveTo(X(c.nuc.x), Y(c.nuc.y)); x.quadraticCurveTo(X((sx + c.nuc.x) / 2 + bend), Y((sy + c.nuc.y) / 2 - bend), X(sx), Y(sy)); x.lineWidth = Math.max(.6, 1.6 * sc); x.strokeStyle = stain ? 'rgba(110,140,210,.3)' : 'rgba(205,140,110,.3)'; x.stroke(); }
    x.restore();
  }
  // 2) dinding sel: dua dinding + lamela tengah yang terang
  for (const c of vis){
    const w = (c.epi ? 4.5 : 3.2) * sc;
    path(c); x.lineJoin = 'round';
    x.lineWidth = Math.max(1.1, w * 1.6); x.strokeStyle = stain ? 'rgba(60,80,140,.5)' : 'rgba(112,82,56,.55)'; x.stroke();
    if (w > .9){ x.lineWidth = Math.max(.6, w * .45); x.strokeStyle = 'rgba(255,252,244,.75)'; x.stroke(); }
    if (c.torn && sc > .3){ x.save(); x.beginPath(); x.arc(X(c.cx), Y(c.cy), Math.sqrt(c.area) * .25 * sc, 0, 7); x.fillStyle = 'rgba(240,232,220,.6)'; x.fill(); x.restore(); }
  }
  // 3) inti sel
  for (const c of vis){ const n = c.nuc, rx = n.rx * sc, ry = n.ry * sc; if (rx < .5) continue;
    x.save(); x.translate(X(n.x), Y(n.y)); x.rotate(n.a);
    const gn = x.createRadialGradient(-rx * .3, -ry * .3, 0, 0, 0, rx);
    if (stain){ gn.addColorStop(0, 'rgba(70,95,190,.85)'); gn.addColorStop(1, 'rgba(25,40,120,.95)'); } else { gn.addColorStop(0, 'rgba(214,206,196,.55)'); gn.addColorStop(1, 'rgba(150,138,126,.6)'); }
    x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.fillStyle = gn; x.fill();
    x.lineWidth = Math.max(.6, .9 * sc); x.strokeStyle = stain ? 'rgba(15,25,80,.8)' : 'rgba(95,85,75,.6)'; x.stroke();
    if (rx > 4){ // kromatin berbintik dan anak inti
      const rk = lcg(Math.round(n.x * 13 + n.y));
      for (let k = 0; k < 18; k++){ const a = rk() * 7, d = rk() * .8; x.beginPath(); x.arc(Math.cos(a) * rx * d, Math.sin(a) * ry * d, Math.max(.4, .7 * sc), 0, 7); x.fillStyle = stain ? 'rgba(10,20,70,.6)' : 'rgba(90,80,70,.35)'; x.fill(); }
      x.beginPath(); x.arc(rx * .2, -ry * .1, Math.max(1, 2.6 * sc), 0, 7); x.fillStyle = stain ? 'rgba(10,15,60,.95)' : 'rgba(80,70,62,.7)'; x.fill();
    }
    x.restore(); }
  // 4) kromoplas (kristal likopen jingga-merah)
  for (const c of vis){
    const big = 3 * sc > 1.4;
    for (const p of c.chr){ if (p.x < vx0 - 10 || p.x > vx1 + 10 || p.y < vy0 - 10 || p.y > vy1 + 10) continue;
      const col = p.c < .45 ? [228, 92, 34] : p.c < .8 ? [204, 52, 22] : [240, 140, 50], a = stain ? .75 : .9;
      if (big){ x.save(); x.translate(X(p.x), Y(p.y)); x.rotate(p.a); x.beginPath(); x.ellipse(0, 0, p.l * sc / 2, p.w * sc / 2, 0, 0, 7);
        x.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${a})`; x.fill(); if (p.l * sc > 6){ x.fillStyle = 'rgba(255,220,180,.5)'; x.beginPath(); x.ellipse(-p.l * sc * .12, -p.w * sc * .12, p.l * sc * .18, p.w * sc * .14, 0, 0, 7); x.fill(); } x.restore(); }
      else if (p.c < .34){ x.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},.55)`; x.fillRect(X(p.x), Y(p.y), 1.1, 1.1); }
    } }
  // 5) gelembung udara (artefak preparat yang selalu ada di praktikum nyata)
  for (const b of TISSUE.bubbles){ const bx = X(b.x), by = Y(b.y), br = b.r * sc; if (bx + br < 0 || bx - br > N || by + br < 0 || by - br > N) continue;
    const gb = x.createRadialGradient(bx - br * .2, by - br * .25, br * .1, bx, by, br);
    gb.addColorStop(0, 'rgba(255,255,255,.75)'); gb.addColorStop(.72, 'rgba(250,248,240,.55)'); gb.addColorStop(.86, 'rgba(70,70,70,.85)'); gb.addColorStop(.95, 'rgba(20,20,20,.95)'); gb.addColorStop(1, 'rgba(120,110,100,.3)');
    x.fillStyle = gb; x.beginPath(); x.arc(bx, by, br, 0, 7); x.fill();
    x.beginPath(); x.arc(bx - br * .28, by - br * .3, br * .12, 0, 7); x.fillStyle = 'rgba(255,255,255,.9)'; x.fill(); }
  // 6) debu dan serpihan
  for (const d of TISSUE.dust){ const dx = X(d.x), dy = Y(d.y), dr = d.r * sc; if (dr < .5 || dx < -dr || dx > N + dr || dy < -dr || dy > N + dr) continue;
    x.save(); x.translate(dx, dy); x.rotate(d.a); x.beginPath(); x.ellipse(0, 0, dr, dr * (.4 + d.k * .5), 0, 0, 7); x.fillStyle = 'rgba(60,50,40,.55)'; x.fill(); x.restore(); }
}

/* ---------- gambar mikroskop (SVG) ---------- */
function scopeSVG(st){
  const rot = st.obj === 4 ? 0 : st.obj === 10 ? -40 : -80, lift = (st.coarse - 50) * .16;
  const obj = (k, ang) => { const o = OBJ[k]; return `<g transform="rotate(${ang} 108 92)"><rect x="101" y="96" width="14" height="${k === 40 ? 30 : k === 10 ? 26 : 20}" rx="2" fill="url(#scMetal)"/><rect x="101" y="${k === 40 ? 112 : k === 10 ? 108 : 104}" width="14" height="3.2" fill="${o.ring}"/><rect x="104" y="${k === 40 ? 124 : k === 10 ? 120 : 114}" width="8" height="4" fill="#20262c"/></g>`; };
  return `<svg viewBox="0 0 220 300" class="sc-body" aria-hidden="true"><defs>
    <linearGradient id="scMetal" x1="0" x2="1"><stop offset="0" stop-color="#6f7a83"/><stop offset=".4" stop-color="#eef2f4"/><stop offset=".6" stop-color="#aeb8bf"/><stop offset="1" stop-color="#6b757d"/></linearGradient>
    <linearGradient id="scBody" x1="0" x2="1"><stop offset="0" stop-color="#d9dde0"/><stop offset=".45" stop-color="#fbfcfc"/><stop offset="1" stop-color="#b9c0c5"/></linearGradient>
    <linearGradient id="scDark" x1="0" x2="1"><stop offset="0" stop-color="#1c2126"/><stop offset=".5" stop-color="#3c454d"/><stop offset="1" stop-color="#171b1f"/></linearGradient>
    <radialGradient id="scLamp" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fffbe8"/><stop offset=".45" stop-color="#ffe9a8" stop-opacity=".9"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="110" cy="290" rx="86" ry="7" fill="#000" opacity=".3" filter="url(#fBlur4)"/>
    <path d="M30,268 C30,256 40,250 56,250 L168,250 C184,250 192,256 192,268 L192,282 L30,282 Z" fill="url(#scBody)" stroke="#9aa4ab" stroke-width="1"/>
    <rect x="30" y="278" width="162" height="6" rx="2" fill="#8d979e"/>
    <circle cx="108" cy="262" r="10" fill="#2b3238"/><circle cx="108" cy="262" r="${st.lamp ? 26 : 0}" fill="url(#scLamp)"/><circle cx="108" cy="262" r="6" fill="${st.lamp ? '#fff7d6' : '#59636b'}"/>
    <path d="M150,250 C150,200 172,170 170,120 C168,82 152,58 128,48 L118,62 C138,72 150,92 150,122 C150,160 128,196 128,250 Z" fill="url(#scBody)" stroke="#9aa4ab" stroke-width="1"/>
    <g transform="translate(0,${lift.toFixed(1)})"><rect x="54" y="150" width="112" height="9" rx="2" fill="url(#scDark)"/><rect x="90" y="159" width="36" height="14" rx="2" fill="url(#scDark)"/><circle cx="108" cy="166" r="5" fill="#59636b"/>
      ${st.slide ? `<rect x="66" y="145" width="76" height="6" rx="1" fill="rgba(220,236,245,.75)" stroke="#9fb3c2" stroke-width=".8"/><ellipse cx="108" cy="148" rx="11" ry="2.2" fill="${st.stain ? '#6c7fc4' : '#e86a42'}" opacity=".85"/>` : ''}
      <path d="M62,147 L84,147 M132,147 L154,147" stroke="#c9d0d5" stroke-width="2.5" stroke-linecap="round"/></g>
    <rect x="98" y="174" width="20" height="16" rx="2" fill="url(#scDark)"/>
    <g transform="rotate(${rot} 108 92)">${obj(4, 0)}${obj(10, 40)}${obj(40, 80)}</g>
    <path d="M86,82 L130,82 L126,96 L90,96 Z" fill="url(#scMetal)"/>
    <path d="M96,82 L82,26 L104,20 L118,80 Z" fill="url(#scBody)" stroke="#9aa4ab" stroke-width="1"/>
    <path d="M78,14 L102,8 L106,22 L82,28 Z" fill="url(#scDark)"/><path d="M80,8 L101,3 L103,9 L82,14 Z" fill="#20262c"/>
    <g transform="translate(160,212)"><circle r="17" fill="url(#scDark)"/><path d="M0,-17 L0,-9" stroke="#9aa4ab" stroke-width="2" transform="rotate(${st.coarse * 3.6})"/><circle r="9" fill="url(#scMetal)"/><path d="M0,-9 L0,-4" stroke="#20262c" stroke-width="1.6" transform="rotate(${st.fine * 7.2})"/></g>
    <text x="186" y="196" font-size="8" fill="#5b6977" font-family="Barlow, sans-serif">kasar</text><text x="178" y="236" font-size="8" fill="#5b6977" font-family="Barlow, sans-serif">halus</text>
  </svg>`;
}

/* ---------- jendela mikroskop ---------- */
R.openScope = function(onDone){
  if (document.querySelector('.sc-ov')) return;
  let ro = null;
  const st = Object.assign({ slide: false, lamp: false, obj: 4, coarse: 30, fine: 50, light: 70, stain: false, cx: 3000, cy: 1900 }, R._scopeState || {});
  const done = Object.assign({ slide: false, lamp: false, f4: false, f10: false, f40: false, stain: false }, R._scopeDone || {});
  const ov = document.createElement('div'); ov.className = 'sc-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Mikroskop cahaya virtual');
  ov.innerHTML = `<div class="sc-box">
    <header class="sc-top"><h2>Mikroskop cahaya · Jaringan buah tomat</h2><button class="sc-x" aria-label="Tutup mikroskop">✕</button></header>
    <div class="sc-grid">
      <div class="sc-left">
        <div class="sc-eye" id="scEye"><canvas id="scSpec"></canvas><svg class="sc-ret" id="scRet" viewBox="0 0 100 100" preserveAspectRatio="none"></svg><div class="sc-msg" id="scMsg"></div></div>
        <p class="sc-read" id="scRead"></p>
        <p class="sc-hint">Geser gambar dengan jari untuk menjelajah preparat. Di mikroskop sungguhan bayangan terbalik: preparat digeser ke kanan, bayangan bergerak ke kiri.</p>
      </div>
      <div class="sc-right">
        <div class="sc-split"><div class="sc-pic" id="scPic"></div>
          <ol class="sc-steps" id="scSteps"></ol></div>
        <div class="sc-ctl">
          <div class="sc-row"><button class="btn-y" id="scSlide"></button><button class="btn-y blue" id="scLampB"></button></div>
          <div class="sc-lbl">Lensa objektif (revolver)</div>
          <div class="sc-objs" id="scObjs">${[4, 10, 40].map(k => `<button class="sc-obj" data-o="${k}" style="--ring:${OBJ[k].ring}"><b>${k}×</b><small>NA ${OBJ[k].na}</small></button>`).join('')}</div>
          <label class="sc-lbl" for="scCoarse">Pemutar kasar (makrometer)</label><input type="range" id="scCoarse" min="0" max="100" step=".5">
          <label class="sc-lbl" for="scFine">Pemutar halus (mikrometer)</label><input type="range" id="scFine" min="0" max="100" step=".5">
          <label class="sc-lbl" for="scLight">Diafragma &amp; intensitas cahaya</label><input type="range" id="scLight" min="10" max="100" step="1">
          <button class="btn-y" id="scStain"></button>
          <p class="sc-fb" id="scFb" role="status"></p>
        </div>
      </div>
    </div></div>`;
  document.body.appendChild(ov);
  const $s = s => ov.querySelector(s), cv = $s('#scSpec'), eye = $s('#scEye');
  const close = () => { ro && ro.disconnect(); R._scopeState = st; R._scopeDone = done; ov.remove(); document.removeEventListener('keydown', onKey); onDone && onDone(done); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  $s('.sc-x').onclick = close; ov.addEventListener('click', e => { if (e.target === ov) close(); });
  let drawPending = false;
  let off = { x: 0, y: 0 };
  const redraw = () => { if (drawPending) return; drawPending = true; requestAnimationFrame(() => { drawPending = false; size(); drawField(cv, st); off = { x: 0, y: 0 }; cv.style.transform = ''; }); };
  const size = () => { const r = eye.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), n = Math.min(1800, Math.max(300, Math.round(r.width * PAD * d))); if (cv.width !== n){ cv.width = n; cv.height = n; } };
  const focusErr = () => Math.abs(st.coarse + (st.fine - 50) * .06 - OBJ[st.obj].t);
  const optics = () => {
    const b = Math.min(16, focusErr() * OBJ[st.obj].k), L = st.light / 100;
    cv.style.filter = st.lamp ? `blur(${b.toFixed(2)}px) brightness(${(.45 + L * .75).toFixed(2)}) contrast(${(1.25 - L * .3).toFixed(2)}) saturate(${(1.1 - L * .15).toFixed(2)})` : 'brightness(0)';
    const sharp = st.lamp && st.slide && b < .7;
    if (sharp && !done['f' + st.obj]){ done['f' + st.obj] = true; window.sfx && sfx.ok && sfx.ok(); }
    return { b, sharp };
  };
  const reticle = () => {
    const fov = OBJ[st.obj].fov, len = BAR[st.obj], w = len / fov * 100;
    $s('#scRet').innerHTML = `<defs><radialGradient id="scVig" cx="50" cy="50" r="50" gradientUnits="userSpaceOnUse"><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset=".93" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000"/></radialGradient><mask id="scHole"><rect width="100" height="100" fill="#fff"/><circle cx="50" cy="50" r="47" fill="#000"/></mask></defs>
      <circle cx="50" cy="50" r="47" fill="url(#scVig)"/><rect width="100" height="100" fill="#06090c" mask="url(#scHole)"/>
      <circle cx="50" cy="50" r="47.2" fill="none" stroke="rgba(120,170,220,.35)" stroke-width=".5"/>
      ${st.lamp ? `<path d="M97,50 L58,50" stroke="#111" stroke-width=".9"/><path d="M58,50 L61,48.6 L61,51.4 Z" fill="#111"/>
      <g transform="translate(${(50 - w / 2).toFixed(2)},80)"><path d="M0,0 L${w.toFixed(2)},0" stroke="#111" stroke-width=".55"/>${Array.from({ length: 11 }, (_, i) => `<path d="M${(i * w / 10).toFixed(2)},0 L${(i * w / 10).toFixed(2)},${i % 5 ? -1.2 : -2.4}" stroke="#111" stroke-width=".35"/>`).join('')}<text x="${(w / 2).toFixed(2)}" y="4.6" text-anchor="middle" font-size="3.4" font-family="Barlow, sans-serif" font-weight="700" fill="#111">${len} µm</text></g>` : ''}`;
  };
  const steps = [['slide', 'Pasang preparat di meja benda, jepit dengan penjepit'], ['lamp', 'Nyalakan lampu, atur diafragma'], ['f4', 'Fokuskan dengan objektif 4× (pemutar kasar)'], ['f10', 'Ganti ke 10×, tajamkan dengan pemutar halus'], ['f40', 'Ganti ke 40×, gunakan pemutar halus saja'], ['stain', 'Tetesi metilen biru: inti sel (tempat DNA) terwarnai biru']];
  const ui = (warn) => {
    const { b, sharp } = optics();
    $s('#scPic').innerHTML = scopeSVG(st);
    $s('#scSteps').innerHTML = steps.map(([k, t]) => `<li class="${done[k] ? 'ok' : ''}">${t}</li>`).join('');
    $s('#scSlide').textContent = st.slide ? '⇧ Lepas preparat' : '⇩ Pasang preparat';
    $s('#scLampB').textContent = st.lamp ? '💡 Matikan lampu' : '💡 Nyalakan lampu';
    $s('#scStain').textContent = st.stain ? '↺ Preparat tanpa pewarna' : '💧 Tetesi metilen biru';
    $s('#scStain').disabled = !st.slide;
    ov.querySelectorAll('.sc-obj').forEach(b => b.classList.toggle('on', +b.dataset.o === st.obj));
    $s('#scCoarse').value = st.coarse; $s('#scFine').value = st.fine; $s('#scLight').value = st.light;
    const o = st.obj, fov = OBJ[o].fov;
    $s('#scRead').innerHTML = `Perbesaran total <b>${10 * o}×</b> (okuler 10× × objektif ${o}×) · diameter bidang pandang ± <b>${fov >= 1000 ? (fov / 1000).toLocaleString('id-ID') + ' mm' : fov + ' µm'}</b>`;
    $s('#scMsg').textContent = !st.lamp ? 'Lampu mati: bidang pandang gelap.' : !st.slide ? 'Belum ada preparat di meja benda.' : '';
    let fb = warn || '';
    if (!fb){
      if (!st.slide) fb = 'Langkah pertama: pasang preparat sayatan tipis buah tomat.';
      else if (!st.lamp) fb = 'Nyalakan lampu agar cahaya menembus preparat.';
      else if (sharp) fb = o === 4 ? '✓ Tajam. Tampak jaringan: sel epidermis kecil di tepi kulit, sel daging buah besar di dalamnya. Ganti ke 10×.' : o === 10 ? '✓ Tajam. Dinding sel, inti di tepi sel, dan butir kromoplas jingga mulai terlihat. Ganti ke 40× untuk detail.' : st.stain ? '✓ Tajam. Inti sel berwarna biru tua: di sinilah sebagian besar DNA tersimpan. Butir jingga-merah = kromoplas berisi kristal likopen.' : '✓ Tajam. Inti sel tampak samar abu-abu. Tetesi metilen biru agar inti (berisi DNA) terlihat jelas.';
      else fb = b > 6 ? 'Gambar sangat buram. Putar pemutar fokus perlahan sampai garis dinding sel tajam.' : 'Hampir tajam. Atur sedikit lagi dengan pemutar halus.';
    }
    $s('#scFb').textContent = fb;
    reticle();
  };
  $s('#scSlide').onclick = () => { st.slide = !st.slide; if (st.slide) done.slide = true; if (!st.slide) st.stain = false; ui(); redraw(); };
  $s('#scLampB').onclick = () => { st.lamp = !st.lamp; if (st.lamp) done.lamp = true; ui(); };
  $s('#scStain').onclick = () => { st.stain = !st.stain; if (st.stain) done.stain = true; ui(); redraw(); };
  ov.querySelectorAll('.sc-obj').forEach(b => b.onclick = () => { const k = +b.dataset.o; if (k === st.obj) return;
    let warn = ''; if (k === 40 && !done.f10) warn = 'Sebaiknya fokuskan dulu pada 10× sebelum memakai 40×, agar objek tetap di tengah dan lensa tidak menyentuh preparat.';
    st.obj = k; ui(warn); redraw(); });
  $s('#scCoarse').oninput = e => { const v = +e.target.value, up = v > st.coarse; st.coarse = v;
    ui(st.obj === 40 && up ? '⚠ Pada 40× jangan memakai pemutar kasar: jarak lensa ke kaca preparat sangat dekat dan lensa bisa menabrak preparat. Gunakan pemutar halus.' : ''); };
  $s('#scFine').oninput = e => { st.fine = +e.target.value; ui(); };
  $s('#scLight').oninput = e => { st.light = +e.target.value; ui(); };
  // geser preparat
  let drag = null;
  eye.addEventListener('pointerdown', e => { if (!st.slide) return; e.preventDefault(); eye.setPointerCapture?.(e.pointerId); drag = { x: e.clientX, y: e.clientY }; });
  eye.addEventListener('pointermove', e => { if (!drag) return; const r = eye.getBoundingClientRect(), sc = r.width / OBJ[st.obj].fov;
    const nx = Math.min(WORLD, Math.max(0, st.cx - (e.clientX - drag.x) / sc)), ny = Math.min(WORLD, Math.max(-300, st.cy - (e.clientY - drag.y) / sc));
    off.x -= (nx - st.cx) * sc; off.y -= (ny - st.cy) * sc; st.cx = nx; st.cy = ny; drag = { x: e.clientX, y: e.clientY };
    cv.style.transform = `translate(${off.x.toFixed(1)}px,${off.y.toFixed(1)}px)`;
    if (Math.abs(off.x) > r.width * .22 || Math.abs(off.y) > r.width * .22) redraw(); });
  const end = () => { if (drag) redraw(); drag = null; }; eye.addEventListener('pointerup', end); eye.addEventListener('pointercancel', end);
  ro = new ResizeObserver(() => redraw()); ro.observe(eye);
  ui(); redraw();
  $s('.sc-x').focus();
};
})();
