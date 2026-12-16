// Canva'daki "Sevkiyatımız ŞEHİR'E" tasarımının birebir kopyası (1080x1350)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const { RENDERS_DIR, ASSETS_DIR } = require('./config');
const cities = require('./cities');
const { cityHeadline } = require('./turkish');

const W = 1080, H = 1350;
const YELLOW = '#F7B500';
const M = 50; // çerçeve kenar boşluğu

const fontDir = path.dirname(require.resolve('@fontsource/abril-fatface/files/abril-fatface-latin-400-normal.woff2'));
GlobalFonts.registerFromPath(path.join(fontDir, 'abril-fatface-latin-400-normal.woff2'), 'Abril');
GlobalFonts.registerFromPath(path.join(fontDir, 'abril-fatface-latin-ext-400-normal.woff2'), 'AbrilExt');
const montDir = path.dirname(require.resolve('@fontsource/montserrat/files/montserrat-latin-800-normal.woff2'));
GlobalFonts.registerFromPath(path.join(montDir, 'montserrat-latin-800-normal.woff2'), 'Mont');
GlobalFonts.registerFromPath(path.join(montDir, 'montserrat-latin-ext-800-normal.woff2'), 'MontExt');
const caliDir = path.dirname(require.resolve('@fontsource/calistoga/files/calistoga-latin-400-normal.woff2'));
GlobalFonts.registerFromPath(path.join(caliDir, 'calistoga-latin-400-normal.woff2'), 'Calistoga');
GlobalFonts.registerFromPath(path.join(caliDir, 'calistoga-latin-ext-400-normal.woff2'), 'CalistogaExt');
const DISPLAY = 'Calistoga, CalistogaExt';

fs.mkdirSync(RENDERS_DIR, { recursive: true });
fs.mkdirSync(ASSETS_DIR, { recursive: true });

function drawCover(ctx, img, x, y, w, h) {
  const s = Math.max(w / img.width, h / img.height);
  const sw = w / s, sh = h / s;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Beyaz çerçeveli, döndürülmüş fotoğraf (polaroid)
function drawPhoto(ctx, img, cx, cy, w, h, deg) {
  const b = 16;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#fff';
  ctx.fillRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b);
  ctx.shadowColor = 'transparent';
  if (img) drawCover(ctx, img, -w / 2, -h / 2, w, h);
  else { ctx.fillStyle = '#ccc'; ctx.fillRect(-w / 2, -h / 2, w, h); }
  ctx.restore();
}

async function loadLogo() {
  for (const f of ['logo.png', 'logo.jpg', 'logo.webp']) {
    const p = path.join(ASSETS_DIR, f);
    if (fs.existsSync(p)) return loadImage(p);
  }
  return null;
}

function drawLogo(ctx, logo, cx, cy, maxW, maxH, pill) {
  if (pill) {
    const pw = maxW + 60, ph = maxH + 30;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    roundRect(ctx, cx - pw / 2, cy - ph / 2, pw, ph, ph / 2);
    ctx.fill();
    ctx.restore();
  }
  if (logo) {
    const s = Math.min(maxW / logo.width, maxH / logo.height);
    ctx.drawImage(logo, cx - (logo.width * s) / 2, cy - (logo.height * s) / 2, logo.width * s, logo.height * s);
  } else {
    ctx.save();
    ctx.font = `${Math.round(maxH * 0.8)}px Mont, MontExt`;
    ctx.fillStyle = pill ? '#5a3b1c' : '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ÖZAY', cx, cy);
    ctx.restore();
  }
}

function drawFrame(ctx, logo) {
  // İnce beyaz çerçeve (üstte logo, altta logo kapsülü için boşluk)
  const m = M, topGapW = 380, botGapW = 420;
  ctx.save();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - topGapW / 2, m); ctx.lineTo(m, m); ctx.lineTo(m, H - 75);
  ctx.lineTo(W / 2 - botGapW / 2, H - 75);
  ctx.moveTo(W / 2 + botGapW / 2, H - 75); ctx.lineTo(W - m, H - 75); ctx.lineTo(W - m, m);
  ctx.lineTo(W / 2 + topGapW / 2, m);
  ctx.stroke();
  ctx.restore();

  // 4) Logolar
  drawLogo(ctx, logo, W / 2, m, 320, 80, false);
  drawLogo(ctx, logo, W / 2, H - 75, 320, 80, true);

}

function fitFont(ctx, text, family, size, maxW) {
  let s = size;
  do { ctx.font = `${s}px ${family}`; s -= 4; } while (ctx.measureText(text).width > maxW && s > 40);
}

async function renderCity(cityName, opts = {}) {
  const city = cities.getCity(cityName);
  if (!city.active) throw new Error(`${city.name} için manzara görseli yok`);
  const dir = cities.cityDir(city.name);
  const bg = await loadImage(path.join(dir, 'manzara', city.active));
  const ships = await Promise.all((city.kapak && city.kapak.length ? city.kapak : city.sevkiyat).slice(0, 2).map((f) => loadImage(path.join(dir, 'sevkiyat', f))));
  const logo = await loadLogo();

  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');

  // 1) Arka plan manzara
  drawCover(ctx, bg, 0, 0, W, H);

  // 2) Yazının okunması için alttan hafif karartma
  const g = ctx.createLinearGradient(0, H * 0.5, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // 3-4) Çerçeve ve logolar
  drawFrame(ctx, logo);

  // 5) İki sevkiyat fotoğrafı
  drawPhoto(ctx, ships[0], 280, 390, 380, 460, -8);
  drawPhoto(ctx, ships[1] || ships[0], 790, 395, 370, 450, 10);

  // 6) Yazılar
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff'; ctx.textAlign = 'left';
  ctx.font = `110px ${DISPLAY}`;
  ctx.fillText(opts.topText || 'Sevkiyatımız', 140, 990);
  const headline = cityHeadline(cities.baseName(city.name), city.ek);
  ctx.fillStyle = YELLOW; ctx.textAlign = 'right';
  fitFont(ctx, headline, DISPLAY, 125, W - 2 * M - 80);
  ctx.fillText(headline, W - M - 45, 1125);
  ctx.restore();

  return save(c);
}

async function save(c) {
  const buf = await c.encode('jpeg', 90);
  const file = `${crypto.randomBytes(12).toString('hex')}.jpg`; // tahmin edilemez ad: Instagram'ın çekmesi için herkese açık
  fs.writeFileSync(path.join(RENDERS_DIR, file), buf);
  return file;
}

// Kaydırmalı paylaşımın 2. ve 3. sayfası: sevkiyat fotoğrafı tam sayfa, aynı çerçeve ve logolarla
async function renderShipment(imgPath, logo) {
  const img = await loadImage(imgPath);
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  drawCover(ctx, img, 0, 0, W, H);
  // Logoların ve çerçevenin her fotoğrafta seçilmesi için üst ve altta hafif gölge
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0.25)'); g.addColorStop(0.15, 'rgba(0,0,0,0)');
  g.addColorStop(0.85, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  drawFrame(ctx, logo);
  return save(c);
}

// Gönderinin tüm sayfaları: [ana tasarım, sevkiyat 1, sevkiyat 2]
async function renderPost(cityName) {
  const city = cities.getCity(cityName);
  const main = await renderCity(cityName);
  const logo = await loadLogo();
  const dir = cities.cityDir(city.name);
  const extras = [];
  // Seçilen tüm sevkiyat fotoğrafları ayrı sayfa olur (seçim sırasıyla, en fazla 9)
  for (const f of city.sevkiyat.slice(0, 9)) extras.push(await renderShipment(path.join(dir, 'sevkiyat', f), logo));
  return [main, ...extras];
}

// WhatsApp için: tasarım hiç kırpılmadan ortalanır, kenarlar aynı görselin bulanık hâliyle doldurulur
const WA = { kare: [1080, 1080], dikey: [1080, 1920] };
async function renderWhatsApp(srcFile, fmt) {
  const [w, h] = WA[fmt] || WA.kare;
  const out = `wa-${fmt}-${srcFile}`;
  const outPath = path.join(RENDERS_DIR, out);
  if (fs.existsSync(outPath)) { const t = new Date(); fs.utimesSync(outPath, t, t); return out; }
  const img = await loadImage(path.join(RENDERS_DIR, srcFile));
  const c = createCanvas(w, h); const ctx = c.getContext('2d');
  // Bulanık arka plan: küçültüp tekrar büyütmek yumuşak bir bulanıklık verir
  const tiny = createCanvas(Math.round(w / 24), Math.round(h / 24));
  drawCover(tiny.getContext('2d'), img, 0, 0, tiny.width, tiny.height);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(tiny, 0, 0, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(0, 0, w, h);
  const s = Math.min(w / img.width, h / img.height);
  const dw = Math.round(img.width * s), dh = Math.round(img.height * s);
  const dx = Math.round((w - dw) / 2), dy = Math.round((h - dh) / 2);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 30;
  ctx.drawImage(img, dx, dy, dw, dh); ctx.restore();
  fs.writeFileSync(outPath, await c.encode('jpeg', 90));
  return out;
}

// ---- TikTok (dikey 9:16, 1080x1920) ----
// TikTok'un kendi yazıları üstte (~140px), altta (~380px) ve sağdaki düğmeler (~140px) görselin üstüne biner;
// önemli her şey bu güvenli alanın içinde tutulur.
const TW = 1080, TH = 1920, TTOP = 150, TBOT = TH - 330;
function drawFrameTall(ctx, logo) {
  const m = 60, topGapW = 380, botGapW = 420;
  ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath();
  ctx.moveTo(TW / 2 - topGapW / 2, TTOP); ctx.lineTo(m, TTOP); ctx.lineTo(m, TBOT); ctx.lineTo(TW / 2 - botGapW / 2, TBOT);
  ctx.moveTo(TW / 2 + botGapW / 2, TBOT); ctx.lineTo(TW - m, TBOT); ctx.lineTo(TW - m, TTOP); ctx.lineTo(TW / 2 + topGapW / 2, TTOP);
  ctx.stroke(); ctx.restore();
  drawLogo(ctx, logo, TW / 2, TTOP, 320, 80, false);
  drawLogo(ctx, logo, TW / 2, TBOT, 320, 80, true);
}
function shadeTall(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, TH);
  g.addColorStop(0, 'rgba(0,0,0,0.30)'); g.addColorStop(0.15, 'rgba(0,0,0,0)');
  g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, TW, TH);
}
async function renderCityTall(cityName, opts = {}) {
  const city = cities.getCity(cityName);
  if (!city.active) throw new Error(`${city.name} için manzara görseli yok`);
  const dir = cities.cityDir(city.name);
  const bg = await loadImage(path.join(dir, 'manzara', city.active));
  const ships = await Promise.all((city.kapak && city.kapak.length ? city.kapak : city.sevkiyat).slice(0, 2).map((f) => loadImage(path.join(dir, 'sevkiyat', f))));
  const logo = await loadLogo();
  const c = createCanvas(TW, TH); const ctx = c.getContext('2d');
  drawCover(ctx, bg, 0, 0, TW, TH);
  shadeTall(ctx);
  drawFrameTall(ctx, logo);
  drawPhoto(ctx, ships[0], 290, 700, 400, 520, -8);
  drawPhoto(ctx, ships[1] || ships[0], 735, 720, 370, 490, 9); // sağdaki TikTok düğmelerinden uzak
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#fff'; ctx.textAlign = 'left';
  ctx.font = `112px ${DISPLAY}`;
  ctx.fillText(opts.topText || 'Sevkiyatımız', 130, 1250);
  const headline = cityHeadline(cities.baseName(city.name), city.ek);
  ctx.fillStyle = YELLOW; ctx.textAlign = 'right';
  fitFont(ctx, headline, DISPLAY, 128, 780); // sağdaki TikTok düğmelerine taşmasın
  ctx.fillText(headline, 900, 1400);
  ctx.restore();
  return save(c);
}
async function renderShipmentTall(imgPath, logo) {
  const img = await loadImage(imgPath);
  const c = createCanvas(TW, TH); const ctx = c.getContext('2d');
  drawCover(ctx, img, 0, 0, TW, TH);
  shadeTall(ctx);
  drawFrameTall(ctx, logo);
  return save(c);
}
// TikTok fotoğraf gönderisi: [ana tasarım, sevkiyat sayfaları...] hepsi 1080x1920
async function renderTikTok(cityName) {
  const city = cities.getCity(cityName);
  const main = await renderCityTall(cityName);
  const logo = await loadLogo();
  const dir = cities.cityDir(city.name);
  const extras = [];
  for (const f of city.sevkiyat.slice(0, 9)) extras.push(await renderShipmentTall(path.join(dir, 'sevkiyat', f), logo));
  return [main, ...extras];
}

// ---- TikTok video (tek sayfa, hareketli, 1080x1920, 30 fps) ----
// Ana tasarım parça parça belirir, ardından sevkiyat fotoğrafları yavaş yakınlaşmayla geçer, sonda ana tasarım.
const { spawn } = require('child_process');
const FFMPEG = (() => { try { return require('ffmpeg-static') || 'ffmpeg'; } catch { return 'ffmpeg'; } })();
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeBack = (x) => { x = clamp(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const seg = (t, a, b) => (t - a) / (b - a);
function drawZoom(ctx, img, scale, ox = 0, oy = 0) {
  const w = TW * scale, h = TH * scale;
  drawCover(ctx, img, (TW - w) / 2 + ox, (TH - h) / 2 + oy, w, h);
}
// TikTok'a özel tasarım (Facebook/Instagram tasarımından bağımsız):
// 1) Şehir manzarası + "YENİ SEVKİYAT" etiketi, büyük şehir adı, yolda giden kamyon
// 2) Sevkiyat fotoğrafları tam ekran, hikâye çubuğu ve sayaçla kayarak geçer
// 3) Kapanış kartı: logo + "Hayırlı olsun ŞEHİR"
const MONT = 'Mont, MontExt';
const DARK = '#141414';
function pill(ctx, text, x, y, size, bg, fg, k = 1) {
  ctx.save(); ctx.font = `${size}px ${MONT}`;
  const w = ctx.measureText(text).width + size * 1.1, h = size * 1.75;
  ctx.translate(x, y); ctx.scale(k, k);
  ctx.fillStyle = bg; roundRect(ctx, 0, -h / 2, w, h, h / 2); ctx.fill();
  ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(text, size * 0.55, size * 0.04);
  ctx.restore(); return w;
}
function truck(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 12;
  ctx.fillStyle = YELLOW; roundRect(ctx, -110, -70, 120, 70, 8); ctx.fill();
  ctx.fillStyle = '#fff'; roundRect(ctx, 14, -52, 52, 52, 10); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#9fd3f5'; roundRect(ctx, 34, -46, 26, 20, 4); ctx.fill();
  ctx.fillStyle = DARK; ctx.font = `26px ${MONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ÖZAY', -50, -35);
  for (const wx of [-80, -20, 44]) { ctx.fillStyle = DARK; ctx.beginPath(); ctx.arc(wx, 4, 15, 0, 7); ctx.fill(); ctx.fillStyle = '#bbb'; ctx.beginPath(); ctx.arc(wx, 4, 6, 0, 7); ctx.fill(); }
  ctx.restore();
}
function bottomShade(ctx, from = 0.45, a = 0.75) {
  const g = ctx.createLinearGradient(0, TH * from, 0, TH);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, TW, TH);
  const t = ctx.createLinearGradient(0, 0, 0, 360); t.addColorStop(0, 'rgba(0,0,0,.45)'); t.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = t; ctx.fillRect(0, 0, TW, 360);
}
function introScene(ctx, A, t) {
  drawZoom(ctx, A.bg, 1.2 - 0.15 * easeOut(t / 3.4));
  bottomShade(ctx, 0.35, 0.8);
  ctx.save(); ctx.globalAlpha = easeOut(seg(t, 0, 0.5)); drawLogo(ctx, A.logo, TW / 2, 230, 300, 76, false); ctx.restore();
  const p = seg(t, 0.15, 0.55);
  if (p > 0) pill(ctx, 'YENİ SEVKİYAT', 90, 1010, 40, YELLOW, DARK, 0.5 + 0.5 * easeBack(p));
  // Şehir adı harf harf yükselir
  ctx.save(); ctx.font = `150px ${DISPLAY}`;
  let size = 150; while (ctx.measureText(A.city).width > 820 && size > 70) { size -= 6; ctx.font = `${size}px ${DISPLAY}`; }
  ctx.textBaseline = 'alphabetic'; ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 20;
  let x = 90;
  [...A.city].forEach((ch, n) => {
    const q = easeBack(seg(t, 0.45 + n * 0.05, 0.85 + n * 0.05));
    const w = ctx.measureText(ch).width;
    if (q > 0) { ctx.globalAlpha = clamp(q); ctx.fillStyle = '#fff'; ctx.fillText(ch, x, 1210 + 80 * (1 - q)); }
    x += w;
  });
  ctx.restore();
  // Rota çizgisi ve kamyon
  const y = 1318, x0 = 90, x1 = 830, r = easeOut(seg(t, 1.1, 2.8));
  ctx.save(); ctx.globalAlpha = easeOut(seg(t, 1.0, 1.3));
  ctx.setLineDash([18, 16]); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  ctx.setLineDash([]); ctx.strokeStyle = YELLOW; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + (x1 - x0) * r, y); ctx.stroke();
  ctx.fillStyle = YELLOW; ctx.beginPath(); ctx.arc(x1, y, 14, 0, 7); ctx.fill();
  ctx.restore();
  if (t > 1.0) truck(ctx, x0 + 60 + (x1 - x0 - 60) * r, y - 14, 0.9);
  const sub = seg(t, 1.7, 2.3);
  if (sub > 0) {
    ctx.save(); ctx.globalAlpha = clamp(sub); ctx.fillStyle = '#fff'; ctx.font = `50px ${MONT}`; ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 12; ctx.fillText('Sevkiyatımız yola çıktı', 90, 1420 + 30 * (1 - easeOut(sub)));
    ctx.restore();
  }
}
function shotScene(ctx, A, img, t, dur, i, n) {
  const k = t / dur;
  drawZoom(ctx, img, i % 2 ? 1.14 - 0.1 * k : 1.04 + 0.1 * k, (i % 2 ? -1 : 1) * 30 * k, 0);
  bottomShade(ctx, 0.6, 0.6);
  // Hikâye çubuğu (TikTok üst menüsünün altında)
  const bw = (TW - 180 - (n - 1) * 12) / n;
  for (let s = 0; s < n; s++) {
    ctx.fillStyle = 'rgba(255,255,255,.35)'; roundRect(ctx, 90 + s * (bw + 12), 170, bw, 8, 4); ctx.fill();
    const f = s < i ? 1 : s === i ? clamp(k) : 0;
    if (f > 0) { ctx.fillStyle = '#fff'; roundRect(ctx, 90 + s * (bw + 12), 170, Math.max(8, bw * f), 8, 4); ctx.fill(); }
  }
  drawLogo(ctx, A.logo, TW / 2, 250, 240, 60, false);
  const p = seg(t, 0.25, 0.6);
  if (p > 0) {
    ctx.save(); ctx.globalAlpha = clamp(p * 1.4);
    const w = pill(ctx, A.city.toLocaleUpperCase('tr-TR'), 90 - 200 * (1 - easeOut(p)), 1450, 44, YELLOW, DARK);
    pill(ctx, `${i + 1}/${n}`, 90 + w + 14 - 200 * (1 - easeOut(p)), 1450, 44, 'rgba(0,0,0,.55)', '#fff');
    ctx.restore();
  }
}
function endScene(ctx, A, t) {
  ctx.fillStyle = '#5c1530'; ctx.fillRect(0, 0, TW, TH);
  const g = ctx.createRadialGradient(TW / 2, 800, 50, TW / 2, 800, 1100);
  g.addColorStop(0, '#b8325e'); g.addColorStop(1, '#3d0a1e'); ctx.fillStyle = g; ctx.fillRect(0, 0, TW, TH);
  // Arkada akan ince çizgiler
  ctx.save(); ctx.globalAlpha = 0.08; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  for (let n = -10; n < 30; n++) { const o = ((n * 90 + t * 120) % 2700) - 900; ctx.beginPath(); ctx.moveTo(o, 0); ctx.lineTo(o + 900, TH); ctx.stroke(); }
  ctx.restore();
  const a = easeBack(seg(t, 0.0, 0.5));
  if (a > 0) { ctx.save(); ctx.translate(TW / 2, 640); ctx.scale(a, a); drawLogo(ctx, A.logo, 0, 0, 420, 110, true); ctx.restore(); }
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const b = seg(t, 0.35, 0.8);
  if (b > 0) { ctx.globalAlpha = clamp(b); ctx.fillStyle = '#fff'; ctx.font = `96px ${DISPLAY}`; ctx.fillText('Hayırlı olsun', TW / 2, 960 + 40 * (1 - easeOut(b))); }
  const c = seg(t, 0.6, 1.1);
  if (c > 0) {
    ctx.globalAlpha = clamp(c); ctx.fillStyle = YELLOW;
    fitFont(ctx, A.city.toLocaleUpperCase('tr-TR'), DISPLAY, 140, 800);
    const k = 0.7 + 0.3 * easeBack(c); ctx.translate(TW / 2, 1130); ctx.scale(k, k); ctx.fillText(A.city.toLocaleUpperCase('tr-TR'), 0, 0);
  }
  ctx.restore();
  const d = seg(t, 1.0, 1.4);
  if (d > 0) { ctx.save(); ctx.globalAlpha = clamp(d); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = `42px ${MONT}`; ctx.textAlign = 'center'; ctx.fillText('Değerli bayimize teşekkür ederiz', TW / 2, 1240); ctx.restore(); }
}
async function renderTikTokVideo(cityName, opts = {}) {
  const city = cities.getCity(cityName);
  if (!city.active) throw new Error(`${city.name} için manzara görseli yok`);
  const dir = cities.cityDir(city.name);
  const A = {
    bg: await loadImage(path.join(dir, 'manzara', city.active)),
    logo: await loadLogo(),
    city: cities.titleTR(cities.baseName(city.name)),
  };
  const shots = await Promise.all(city.sevkiyat.slice(0, opts.maxShots || 5).map((f) => loadImage(path.join(dir, 'sevkiyat', f))));
  const FPS = opts.fps || 30, INTRO = 3.4, SHOT = 2.3, FADE = 0.35, END = 2.6;
  const scenes = [{ d: INTRO, f: (c, t) => introScene(c, A, t) }];
  shots.forEach((img, i) => scenes.push({ d: SHOT, f: (c, t) => shotScene(c, A, img, t, SHOT, i, shots.length) }));
  scenes.push({ d: END, f: (c, t) => endScene(c, A, t) });
  let start = 0; for (const s of scenes) { s.a = start; start += s.d - FADE; }
  const total = start + FADE;
  const frames = Math.round(total * FPS);

  const file = `${crypto.randomBytes(12).toString('hex')}.mp4`;
  const out = path.join(RENDERS_DIR, file);
  const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${TW}x${TH}`, '-r', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
  let err = ''; ff.stderr.on('data', (d) => { err += d; });
  const done = new Promise((res, rej) => { ff.on('close', (code) => (code === 0 ? res() : rej(new Error('Video oluşturulamadı: ' + err.slice(0, 200))))); ff.on('error', rej); });
  const c = createCanvas(TW, TH); const ctx = c.getContext('2d');
  const off = createCanvas(TW, TH); const octx = off.getContext('2d');
  for (let n = 0; n < frames; n++) {
    const T = n / FPS;
    const act = scenes.filter((s) => T >= s.a && T < s.a + s.d);
    act[0].f(ctx, T - act[0].a);
    if (act[1]) { // geçiş: sonraki sahne yumuşakça belirir
      act[1].f(octx, T - act[1].a);
      ctx.save(); ctx.globalAlpha = clamp((T - act[1].a) / FADE); ctx.drawImage(off, 0, 0); ctx.restore();
    }
    const buf = Buffer.from(ctx.getImageData(0, 0, TW, TH).data.buffer);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await done;
  return file;
}

module.exports = { renderCity, renderPost, renderWhatsApp, renderTikTok, renderTikTokVideo };
