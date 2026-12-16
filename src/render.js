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

// ---- TikTok video: ayrı dosyada (src/tiktokvideo.js) ----
const renderTikTokVideo = (...a) => require('./tiktokvideo').renderTikTokVideo(...a);

module.exports = { renderCity, renderPost, renderWhatsApp, renderTikTok, renderTikTokVideo,
  helpers: { drawCover, roundRect, drawLogo, loadLogo, fitFont, DISPLAY, YELLOW, save } };
