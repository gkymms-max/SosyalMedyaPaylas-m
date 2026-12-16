// TikTok'a özel hareketli video (1080x1920, 30 fps). Facebook/Instagram tasarımından bağımsızdır.
// Sahneler: logo açılışı → şehir girişi (kinetik yazı, konum iğnesi, kamyon) → sevkiyat fotoğrafları
// (çerçeveli kartlar, kayan geçişler) → kolaj ve "ulaştı" damgası → konfetili kapanış.
// Ayarlar'dan müzik yüklendiyse videoya eklenir.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const { RENDERS_DIR, ASSETS_DIR } = require('./config');
const cities = require('./cities');
const { helpers: H } = require('./render');

const W = 1080, HGT = 1920, FPS = 30;
const YEL = '#F7B500', BORDO = '#9C234A', DARK = '#141414';
const MONT = 'Mont, MontExt';
const FFMPEG = (() => { try { return require('ffmpeg-static') || 'ffmpeg'; } catch { return 'ffmpeg'; } })();

// ---- yardımcılar ----
const clamp = (x) => Math.max(0, Math.min(1, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const eInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const eBack = (x) => { x = clamp(x); const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const eElastic = (x) => { x = clamp(x); if (x === 0 || x === 1) return x; return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI) / 3) + 1; };
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function blurred(img, f = 22) {
  const sm = createCanvas(Math.max(8, Math.round(W / f)), Math.max(8, Math.round(HGT / f)));
  H.drawCover(sm.getContext('2d'), img, 0, 0, sm.width, sm.height);
  const c = createCanvas(W, HGT); const x = c.getContext('2d');
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(sm, 0, 0, W, HGT);
  return c;
}
function zoomDraw(ctx, img, s, ox = 0, oy = 0, rot = 0) {
  ctx.save(); ctx.translate(W / 2 + ox, HGT / 2 + oy); ctx.rotate(rot); ctx.scale(s, s);
  H.drawCover(ctx, img, -W / 2, -HGT / 2, W, HGT); ctx.restore();
}
function vignette(ctx, a = 0.55) {
  const g = ctx.createRadialGradient(W / 2, HGT / 2, HGT * 0.25, W / 2, HGT / 2, HGT * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, HGT);
}
function grad(ctx, y0, y1, a0, a1) {
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(0,0,0,${a0})`); g.addColorStop(1, `rgba(0,0,0,${a1})`);
  ctx.fillStyle = g; ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
}
function pill(ctx, text, x, y, size, bg, fg, { align = 'left', k = 1, alpha = 1 } = {}) {
  ctx.save(); ctx.font = `${size}px ${MONT}`;
  const w = ctx.measureText(text).width + size * 1.2, h = size * 1.8;
  ctx.globalAlpha *= alpha; ctx.translate(x + (align === 'center' ? 0 : w / 2), y); ctx.scale(k, k);
  ctx.fillStyle = bg; H.roundRect(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill();
  ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText(text, 0, size * 0.05);
  ctx.restore(); return w;
}
// Logo kapsülü + üzerinden geçen parlama
function logoShine(ctx, logo, cx, cy, s, shine) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  H.drawLogo(ctx, logo, 0, 0, 420, 110, true);
  if (shine > 0 && shine < 1) {
    const pw = 480, ph = 140; ctx.beginPath(); H.roundRect(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2); ctx.clip();
    const x = -pw + shine * pw * 2; const g = ctx.createLinearGradient(x - 80, 0, x + 80, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.rotate(-0.3); ctx.fillRect(-pw, -ph * 2, pw * 2, ph * 4);
  }
  ctx.restore();
}
function particles(ctx, t, seed, n, color) {
  const r = rng(seed); ctx.save();
  for (let i = 0; i < n; i++) {
    const x0 = r() * W, sp = 40 + r() * 120, size = 3 + r() * 10, ph = r() * 10;
    const y = HGT - ((t * sp + r() * HGT) % (HGT + 100)); const x = x0 + Math.sin(t * 1.2 + ph) * 30;
    ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 2 + ph)); ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, size, 0, 7); ctx.fill();
  }
  ctx.restore();
}
function pin(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 8;
  ctx.fillStyle = YEL; ctx.beginPath(); ctx.arc(0, -70, 46, Math.PI * 0.82, Math.PI * 2.18); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.fillStyle = DARK; ctx.beginPath(); ctx.arc(0, -72, 18, 0, 7); ctx.fill();
  ctx.restore();
}
function truck(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 30) * 1.5); ctx.scale(s, s);
  // hız çizgileri
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const o = ((t * 900 + i * 70) % 160); ctx.beginPath(); ctx.moveTo(-150 - o, -50 + i * 22); ctx.lineTo(-210 - o, -50 + i * 22); ctx.stroke(); }
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 14;
  ctx.fillStyle = YEL; H.roundRect(ctx, -130, -90, 150, 90, 10); ctx.fill();
  ctx.fillStyle = '#fff'; H.roundRect(ctx, 26, -66, 64, 66, 12); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#9fd3f5'; H.roundRect(ctx, 50, -58, 32, 24, 5); ctx.fill();
  ctx.fillStyle = DARK; ctx.font = `32px ${MONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ÖZAY', -55, -45);
  for (const wx of [-95, -25, 60]) {
    ctx.save(); ctx.translate(wx, 4); ctx.rotate(t * 20); ctx.fillStyle = DARK; ctx.beginPath(); ctx.arc(0, 0, 19, 0, 7); ctx.fill();
    ctx.fillStyle = '#bbb'; ctx.fillRect(-3, -12, 6, 24); ctx.fillRect(-12, -3, 24, 6); ctx.restore();
  }
  ctx.restore();
}
// Kalın, konturlu, parlayan yazı
function bigText(ctx, text, x, y, size, fill, { align = 'left', stroke = 'rgba(0,0,0,.55)', glow = 0 } = {}) {
  ctx.save(); ctx.font = `${size}px ${H.DISPLAY}`; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.09; ctx.strokeStyle = stroke;
  if (glow) { ctx.shadowColor = fill; ctx.shadowBlur = glow; }
  ctx.strokeText(text, x, y); ctx.shadowBlur = 0; ctx.fillStyle = fill; ctx.fillText(text, x, y); ctx.restore();
}
function fitSize(ctx, text, family, size, maxW) { ctx.save(); let s = size; ctx.font = `${s}px ${family}`; while (ctx.measureText(text).width > maxW && s > 50) { s -= 4; ctx.font = `${s}px ${family}`; } ctx.restore(); return s; }
function rotatingBadge(ctx, x, y, r, t, text) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = YEL; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.fillStyle = DARK; ctx.font = `${Math.round(r * 0.22)}px ${MONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const chars = [...text]; ctx.rotate(t * 1.2);
  chars.forEach((ch, i) => { ctx.save(); ctx.rotate((i / chars.length) * Math.PI * 2); ctx.fillText(ch, 0, -r * 0.72); ctx.restore(); });
  ctx.restore();
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = DARK; ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, 7); ctx.fill();
  ctx.fillStyle = YEL; ctx.font = `${Math.round(r * 0.32)}px ${MONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✓', 0, 2);
  ctx.restore();
}
function polaroid(ctx, img, cx, cy, w, h, rot, kb = 1, shadow = 1) {
  const b = Math.round(w * 0.035);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.shadowColor = `rgba(0,0,0,${0.5 * shadow})`; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
  ctx.fillStyle = '#fff'; H.roundRect(ctx, -w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b, 14); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.beginPath(); H.roundRect(ctx, -w / 2, -h / 2, w, h, 8); ctx.clip();
  const s = kb; H.drawCover(ctx, img, -w / 2 * s, -h / 2 * s, w * s, h * s);
  ctx.restore();
}
function storyBars(ctx, n, i, k) {
  const bw = (W - 180 - (n - 1) * 12) / n;
  for (let s = 0; s < n; s++) {
    ctx.fillStyle = 'rgba(255,255,255,.35)'; H.roundRect(ctx, 90 + s * (bw + 12), 168, bw, 8, 4); ctx.fill();
    const f = s < i ? 1 : s === i ? clamp(k) : 0;
    if (f > 0) { ctx.fillStyle = '#fff'; H.roundRect(ctx, 90 + s * (bw + 12), 168, Math.max(8, bw * f), 8, 4); ctx.fill(); }
  }
}

// ---- sahneler ----
function sceneLogo(ctx, A, t, d) {
  const g = ctx.createRadialGradient(W / 2, HGT * 0.45, 40, W / 2, HGT * 0.45, HGT * 0.8);
  g.addColorStop(0, '#c43a68'); g.addColorStop(0.55, '#6e1232'); g.addColorStop(1, '#25050f'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, HGT);
  // dönen ışık huzmeleri
  ctx.save(); ctx.translate(W / 2, HGT * 0.45); ctx.rotate(t * 0.4); ctx.globalAlpha = 0.08;
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-60, -1600); ctx.lineTo(60, -1600); ctx.fill(); }
  ctx.restore();
  // halkalar
  for (let i = 0; i < 3; i++) { const p = seg(t, 0.15 + i * 0.18, 1.0 + i * 0.18); if (p > 0 && p < 1) { ctx.save(); ctx.globalAlpha = 1 - p; ctx.strokeStyle = YEL; ctx.lineWidth = 8 * (1 - p) + 2; ctx.beginPath(); ctx.arc(W / 2, HGT * 0.45, 140 + p * 600, 0, 7); ctx.stroke(); ctx.restore(); } }
  logoShine(ctx, A.logo, W / 2, HGT * 0.45, 0.3 + 0.95 * eBack(seg(t, 0, 0.5)), seg(t, 0.55, 1.15));
  const p = seg(t, 0.5, 0.9);
  if (p > 0) { ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = '#fff'; ctx.font = `44px ${MONT}`; ctx.textAlign = 'center'; ctx.letterSpacing = '12px'; ctx.fillText('S E V K İ Y A T', W / 2, HGT * 0.45 + 160 + 20 * (1 - eOut(p))); ctx.restore(); }
}
function sceneCity(ctx, A, t, d) {
  zoomDraw(ctx, A.bg, 1.28 - 0.2 * eOut(t / d), 0, -40 * (t / d));
  grad(ctx, HGT * 0.35, HGT, 0, 0.85); grad(ctx, 0, 420, 0.5, 0); vignette(ctx, 0.4);
  particles(ctx, t, 7, 26, 'rgba(255,230,150,1)');
  H.drawLogo(ctx, A.logo, W / 2, 250, 260, 66, false);
  // YENİ / SEVKİYAT kelimeleri büyükten çarpar
  const w1 = seg(t, 0.05, 0.4), w2 = seg(t, 0.3, 0.65);
  if (w1 > 0) { ctx.save(); ctx.globalAlpha = clamp(w1 * 2); const k = 2.6 - 1.6 * eOut(w1); ctx.translate(95, 1000); ctx.scale(k, k); bigText(ctx, 'YENİ', 0, 0, 96, '#fff'); ctx.restore(); }
  if (w2 > 0) {
    ctx.save(); ctx.globalAlpha = clamp(w2 * 2);
    const bar = eOut(seg(t, 0.55, 0.9)); ctx.fillStyle = YEL; ctx.fillRect(80, 1027, 720 * bar, 112);
    const k = 2.6 - 1.6 * eOut(w2); ctx.translate(95, 1122); ctx.scale(k, k); bigText(ctx, 'SEVKİYAT', 0, 0, 104, bar > 0.5 ? DARK : '#fff', { stroke: bar > 0.5 ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,.55)' }); ctx.restore();
  }
  // şehir adı: harfler sırayla zıplar
  const size = fitSize(ctx, A.city, H.DISPLAY, 170, 720);
  ctx.save(); ctx.font = `${size}px ${H.DISPLAY}`; const cw = ctx.measureText(A.city).width; let x = 90;
  [...A.city].forEach((ch, n) => {
    const q = seg(t, 0.8 + n * 0.055, 1.25 + n * 0.055); const w = ctx.measureText(ch).width;
    if (q > 0) { ctx.save(); ctx.globalAlpha = clamp(q * 2); const k = eBack(q); ctx.translate(x + w / 2, 1320); ctx.scale(k, k); bigText(ctx, ch, -w / 2, 0, size, YEL, { glow: 28 }); ctx.restore(); }
    x += w;
  });
  ctx.restore();
  // konum iğnesi şehir adının yanına düşer + dalga
  const px = Math.min(90 + cw + 70, 900), pd = seg(t, 1.2, 1.7);
  if (pd > 0) {
    for (let i = 0; i < 2; i++) { const r = seg(t, 1.5 + i * 0.35, 2.3 + i * 0.35); if (r > 0 && r < 1) { ctx.save(); ctx.globalAlpha = (1 - r) * 0.9; ctx.strokeStyle = YEL; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(px, 1300, 20 + r * 90, 6 + r * 28, 0, 0, 7); ctx.stroke(); ctx.restore(); } }
    pin(ctx, px, 1300 - 320 * (1 - eElastic(pd)), 0.9);
  }
  // kamyon yola çıkar
  const tr = seg(t, 1.3, d);
  if (tr > 0) {
    ctx.save(); ctx.globalAlpha = clamp(tr * 4); ctx.setLineDash([22, 18]); ctx.lineDashOffset = -t * 120; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(90, 1450); ctx.lineTo(930, 1450); ctx.stroke(); ctx.restore();
    truck(ctx, -150 + 1000 * eInOut(tr), 1438, 0.9, t);
  }
  const sb = seg(t, 1.9, 2.3);
  if (sb > 0) pill(ctx, 'YOLA ÇIKTI', 90, 1545, 40, '#fff', DARK, { k: eBack(sb), alpha: clamp(sb * 2) });
}
function scenePhoto(ctx, A, i, t, d) {
  const img = A.shots[i], k = t / d;
  ctx.drawImage(A.shotsBlur[i], 0, 0); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, W, HGT);
  particles(ctx, t + i * 3, 100 + i, 14, 'rgba(255,255,255,1)');
  const e = eOut(seg(t, 0, 0.45));
  const rot = (i % 2 ? 1 : -1) * (0.06 * (1 - e) + 0.025) + Math.sin(t * 1.4) * 0.008;
  polaroid(ctx, img, W / 2, 900 + 80 * (1 - e), 820, 1060, rot, 1.04 + 0.1 * k, 1);
  rotatingBadge(ctx, 860, 420, 92, t + i, 'ÖZAY PLİSE • ÖZAY PLİSE • ');
  storyBars(ctx, A.shots.length, i, k);
  H.drawLogo(ctx, A.logo, W / 2, 250, 230, 58, false);
  const p = seg(t, 0.25, 0.55);
  if (p > 0) {
    const w = pill(ctx, A.city.toLocaleUpperCase('tr-TR'), 110 - 250 * (1 - eOut(p)), 1520, 46, YEL, DARK);
    pill(ctx, `${i + 1}/${A.shots.length}`, 110 + w + 14 - 250 * (1 - eOut(p)), 1520, 46, 'rgba(0,0,0,.6)', '#fff', { k: eBack(seg(t, 0.4, 0.7)) });
  }
}
function sceneCollage(ctx, A, t, d) {
  ctx.drawImage(A.bgBlur, 0, 0); ctx.fillStyle = 'rgba(40,5,18,.45)'; ctx.fillRect(0, 0, W, HGT);
  particles(ctx, t, 55, 20, 'rgba(255,220,120,1)');
  const n = A.shots.length; const r = rng(42);
  const cols = n <= 2 ? n : n <= 4 ? 2 : 3; const rows = Math.ceil(n / cols);
  const cw = cols === 3 ? 270 : cols === 2 ? 380 : 560, ch = cw * 1.25;
  const gx = (W - cols * (cw + 50)) / 2 + (cw + 50) / 2, gy = 820 - (rows - 1) * (ch + 60) / 2;
  A.shots.forEach((img, j) => {
    const c = j % cols, rr = Math.floor(j / cols);
    const tx = gx + c * (cw + 50), ty = gy + rr * (ch + 60), rot = (r() - 0.5) * 0.22;
    const sx = r() > 0.5 ? -500 : W + 500, sy = ty + (r() - 0.5) * 800;
    const p = eOut(seg(t, 0.06 * j, 0.06 * j + 0.5));
    if (p > 0) polaroid(ctx, img, sx + (tx - sx) * p, sy + (ty - sy) * p, cw, ch, rot + (1 - p) * 0.8 * (sx < 0 ? -1 : 1), 1, 0.8);
  });
  // damga: ŞEHİR'E ULAŞTI
  const st = seg(t, 0.75, 1.05);
  if (st > 0) {
    const shake = st < 1 ? 0 : Math.max(0, 1 - (t - 1.05) / 0.25) * 14 * Math.sin(t * 90);
    ctx.save(); ctx.translate(W / 2 + shake, 1500); ctx.rotate(-0.08); const k = 3 - 2 * eOut(st); ctx.scale(k, k); ctx.globalAlpha = clamp(st * 1.6);
    const size = fitSize(ctx, A.headline, H.DISPLAY, 110, 820);
    ctx.font = `${size}px ${H.DISPLAY}`; const w = ctx.measureText(A.headline).width + 80;
    ctx.fillStyle = YEL; H.roundRect(ctx, -w / 2, -size * 0.95, w, size * 1.35, 24); ctx.fill();
    ctx.fillStyle = DARK; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(A.headline, 0, size * 0.18);
    ctx.restore();
    const u = seg(t, 1.0, 1.3); if (u > 0) pill(ctx, 'ULAŞTI', W / 2, 1650, 48, '#fff', DARK, { align: 'center', k: eBack(u) });
  }
}
function sceneEnd(ctx, A, t, d) {
  const g = ctx.createLinearGradient(0, 0, W, HGT); const h = (Math.sin(t * 1.5) + 1) / 2;
  g.addColorStop(0, '#2a0712'); g.addColorStop(0.45 + 0.1 * h, '#a12a52'); g.addColorStop(1, '#3d0a1e'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, HGT);
  ctx.save(); ctx.globalAlpha = 0.07; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  for (let n = -10; n < 30; n++) { const o = ((n * 90 + t * 160) % 2700) - 900; ctx.beginPath(); ctx.moveTo(o, 0); ctx.lineTo(o + 900, HGT); ctx.stroke(); }
  ctx.restore();
  // konfeti patlaması
  const r = rng(9); const cols = [YEL, '#fff', '#ff8fb3', '#ffd966'];
  for (let i = 0; i < 140; i++) {
    const a = r() * Math.PI * 2, v = 700 + r() * 1300, sz = 10 + r() * 16, spin = (r() - 0.5) * 14, c = cols[i % 4], delay = r() * 0.15;
    const tt = Math.max(0, t - 0.15 - delay); if (tt <= 0) continue;
    const x = W / 2 + Math.cos(a) * v * tt * Math.exp(-tt * 1.2), y = HGT * 0.36 + Math.sin(a) * v * tt * Math.exp(-tt * 1.2) + 380 * tt * tt;
    ctx.save(); ctx.translate(x, y); ctx.rotate(spin * tt); ctx.scale(1, Math.cos(tt * spin)); ctx.globalAlpha = clamp(1.6 - tt * 0.6); ctx.fillStyle = c; ctx.fillRect(-sz / 2, -sz / 4, sz, sz / 2); ctx.restore();
  }
  logoShine(ctx, A.logo, W / 2, HGT * 0.36, 1.05 * eBack(seg(t, 0, 0.45)), seg(t, 0.6, 1.3));
  const b = seg(t, 0.35, 0.75);
  if (b > 0) { ctx.save(); ctx.globalAlpha = b; bigText(ctx, 'Hayırlı olsun', W / 2, 960 + 40 * (1 - eOut(b)), 104, '#fff', { align: 'center' }); ctx.restore(); }
  const c = seg(t, 0.6, 1.05);
  if (c > 0) {
    const up = A.city.toLocaleUpperCase('tr-TR'); const size = fitSize(ctx, up, H.DISPLAY, 170, 860);
    ctx.save(); ctx.translate(W / 2, 1160); const k = eBack(c); ctx.scale(k, k); bigText(ctx, up, 0, 0, size, YEL, { align: 'center', glow: 40 }); ctx.restore();
  }
  const e = seg(t, 1.0, 1.4);
  if (e > 0) { ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = `44px ${MONT}`; ctx.textAlign = 'center'; ctx.fillText('Değerli bayimize teşekkür ederiz', W / 2, 1270); ctx.restore(); }
  const f = seg(t, 1.25, 1.6);
  if (f > 0) pill(ctx, '@ozayplise', W / 2, 1420, 44, YEL, DARK, { align: 'center', k: eBack(f) });
}

// ---- geçişler ----
function transition(ctx, type, a, b, p, tmp) {
  const e = eInOut(p);
  if (type === 'whip' || type === 'whipUp') {
    // hızlı kaydırma + hareket bulanıklığı
    const tc = tmp.getContext('2d'); const horiz = type === 'whip';
    const off = e * (horiz ? W : HGT);
    tc.drawImage(a, horiz ? -off : 0, horiz ? 0 : -off); tc.drawImage(b, horiz ? (horiz ? W : 0) - off : 0, horiz ? 0 : HGT - off);
    const v = Math.sin(p * Math.PI) * 90; ctx.drawImage(tmp, 0, 0);
    for (let s = 1; s <= 4; s++) { ctx.save(); ctx.globalAlpha = 1 / (s + 1); ctx.drawImage(tmp, horiz ? (s - 2.5) * v / 2 : 0, horiz ? 0 : (s - 2.5) * v / 2); ctx.restore(); }
  } else if (type === 'zoom') {
    ctx.drawImage(b, 0, 0);
    ctx.save(); ctx.globalAlpha = 1 - e; ctx.translate(W / 2, HGT / 2); const s = 1 + 0.5 * e; ctx.scale(s, s); ctx.drawImage(a, -W / 2, -HGT / 2); ctx.restore();
  } else { // flash
    ctx.drawImage(p < 0.5 ? a : b, 0, 0);
    ctx.save(); ctx.globalAlpha = Math.sin(p * Math.PI); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, HGT); ctx.restore();
  }
}

function findMusic() {
  for (const f of ['muzik.mp3', 'muzik.m4a', 'muzik.aac', 'muzik.wav']) { const p = path.join(ASSETS_DIR, f); if (fs.existsSync(p)) return p; }
  return null;
}

async function renderTikTokVideo(cityName, opts = {}) {
  const city = cities.getCity(cityName);
  if (!city.active) throw new Error(`${city.name} için manzara görseli yok`);
  if (!city.sevkiyat.length) throw new Error(`${city.name} için sevkiyat fotoğrafı yok`);
  const dir = cities.cityDir(city.name);
  const bg = await loadImage(path.join(dir, 'manzara', city.active));
  const shots = await Promise.all(city.sevkiyat.slice(0, opts.maxShots || 6).map((f) => loadImage(path.join(dir, 'sevkiyat', f))));
  const { cityHeadline } = require('./turkish');
  const A = {
    bg, bgBlur: blurred(bg), shots, shotsBlur: shots.map((s) => blurred(s)), logo: await H.loadLogo(),
    city: cities.titleTR(cities.baseName(city.name)), headline: cityHeadline(cities.baseName(city.name), city.ek),
  };
  const PH = shots.length > 4 ? 1.7 : 2.1;
  const scenes = [
    { d: 1.5, f: (c, t, d) => sceneLogo(c, A, t, d), tr: 'flash' },
    { d: 3.4, f: (c, t, d) => sceneCity(c, A, t, d), tr: 'whip' },
    ...shots.map((_, i) => ({ d: PH, f: (c, t, d) => scenePhoto(c, A, i, t, d), tr: i === shots.length - 1 ? 'zoom' : (i % 2 ? 'whip' : 'whipUp') })),
    { d: 2.2, f: (c, t, d) => sceneCollage(c, A, t, d), tr: 'flash' },
    { d: 3.2, f: (c, t, d) => sceneEnd(c, A, t, d) },
  ];
  const TR = 0.32; let at = 0;
  for (const s of scenes) { s.a = at; at += s.d - TR; }
  const total = at + TR; const frames = Math.round(total * FPS);

  const file = `${crypto.randomBytes(12).toString('hex')}.mp4`;
  const out = path.join(RENDERS_DIR, file);
  const music = opts.music === false ? null : findMusic();
  const args = ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${HGT}`, '-r', String(FPS), '-i', '-'];
  if (music) args.push('-stream_loop', '-1', '-i', music);
  args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-threads', '2', '-x264-params', 'rc-lookahead=10', '-pix_fmt', 'yuv420p', '-movflags', '+faststart');
  if (music) args.push('-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '160k', '-af', `afade=t=in:d=0.3,afade=t=out:st=${(total - 1.2).toFixed(2)}:d=1.2`, '-t', total.toFixed(2), '-shortest');
  args.push(out);
  const ff = spawn(FFMPEG, args);
  let err = ''; let exited = false;
  ff.stderr.on('data', (x) => { err += x; });
  ff.stdin.on('error', () => {}); // ffmpeg erken kapanırsa sunucu çökmesin
  const done = new Promise((res, rej) => {
    ff.on('close', (code, sig) => {
      exited = true;
      if (code === 0) return res();
      const msg = `ffmpeg kod=${code} sinyal=${sig || '-'} ${err.trim().slice(-400)}`;
      console.error('[tiktok-video]', msg);
      rej(new Error('Video oluşturulamadı: ' + msg));
    });
    ff.on('error', (e) => { exited = true; console.error('[tiktok-video]', e); rej(e); });
  });
  done.catch(() => {});
  const closed = new Promise((r) => ff.once('close', r));

  const c = createCanvas(W, HGT), ctx = c.getContext('2d');
  const ca = createCanvas(W, HGT), cb = createCanvas(W, HGT), tmp = createCanvas(W, HGT);
  for (let n = 0; n < frames; n++) {
    const T = n / FPS;
    const act = scenes.filter((s) => T >= s.a && T < s.a + s.d);
    if (act.length > 1) {
      const [s1, s2] = act;
      s1.f(ca.getContext('2d'), T - s1.a, s1.d); s2.f(cb.getContext('2d'), T - s2.a, s2.d);
      transition(ctx, s1.tr || 'flash', ca, cb, (T - s2.a) / TR, tmp);
    } else if (act.length) act[0].f(ctx, T - act[0].a, act[0].d);
    const buf = Buffer.from(ctx.getImageData(0, 0, W, HGT).data.buffer);
    if (exited) break;
    if (!ff.stdin.write(buf)) await Promise.race([new Promise((r) => ff.stdin.once('drain', r)), closed]);
  }
  if (!exited) ff.stdin.end();
  await done;
  return file;
}

module.exports = { renderTikTokVideo, findMusic };
