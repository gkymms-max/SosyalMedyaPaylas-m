// Şehir klasörleri: data/sehirler/<Şehir>/{manzara,sevkiyat}/ + city.json
const fs = require('fs');
const path = require('path');
const { CITIES_DIR } = require('./config');

const IMG_RE = /\.(jpe?g|png|webp)$/i;
fs.mkdirSync(CITIES_DIR, { recursive: true });

function safeName(name) {
  const n = String(name || '').trim().replace(/\s+/g, ' ');
  if (!n || n.length > 60 || /[\/\\:*?"<>|]/.test(n) || n.startsWith('.')) {
    throw new Error('Geçersiz klasör adı');
  }
  return n;
}

// "Ankara 2" gibi ikinci sevkiyat klasörlerinin tasarımda/açıklamada görünen adı: "Ankara"
function baseName(name) { return String(name).replace(/\s*(\(\d+\)|#\d+|\d+)$/, '').trim() || String(name); }

const lowerTR = (x) => String(x).toLocaleLowerCase('tr-TR');
// "aNKARA" -> "Ankara", "kahramanmaraş" -> "Kahramanmaraş" (Türkçe İ/ı kurallarıyla)
function titleTR(x) {
  return lowerTR(x).split(' ').filter(Boolean).map((w) => w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1)).join(' ');
}

// Aynı şehir için sıradaki boş klasör adı: Ankara -> Ankara 2 -> Ankara 3.
// Büyük/küçük harf fark etmez; var olan şehrin yazımı, yoksa "Ankara" biçimi kullanılır.
function nextFreeName(name) {
  const typed = baseName(safeName(name));
  const existing = fs.existsSync(CITIES_DIR) ? fs.readdirSync(CITIES_DIR) : [];
  const same = existing.filter((d) => lowerTR(baseName(d)) === lowerTR(typed));
  const base = same.length ? baseName(same.sort((a, b) => a.length - b.length)[0]) : titleTR(typed);
  const taken = new Set(same.map(lowerTR));
  if (!taken.has(lowerTR(base))) return base;
  for (let i = 2; i < 100; i++) if (!taken.has(lowerTR(`${base} ${i}`))) return `${base} ${i}`;
  throw new Error('Çok fazla klasör var');
}

function cityDir(name) { return path.join(CITIES_DIR, safeName(name)); }

function ensureCity(name) {
  const dir = cityDir(name);
  fs.mkdirSync(path.join(dir, 'manzara'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'sevkiyat'), { recursive: true });
  return dir;
}

function readMeta(name) {
  const file = path.join(cityDir(name), 'city.json');
  let meta = {};
  try { meta = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {}
  return { name: safeName(name), ek: '', query: '', active: null, used: [], credits: {}, sevkiyat: [], ...meta };
}

function writeMeta(name, meta) {
  ensureCity(name);
  // Önce geçici dosyaya yaz: disk dolarsa city.json bozulmasın
  const f = path.join(cityDir(name), 'city.json');
  fs.writeFileSync(f + '.tmp', JSON.stringify(meta, null, 2));
  fs.renameSync(f + '.tmp', f);
}

function listImages(name, sub) {
  const dir = path.join(cityDir(name), sub);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => IMG_RE.test(f))
    .map((f) => ({ file: f, mtime: fs.statSync(path.join(dir, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime)
    .map((x) => x.file);
}

function listCities() {
  return fs.readdirSync(CITIES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b, 'tr'))
    .map((name) => {
      ensureCity(name);
      const meta = readMeta(name);
      const manzara = listImages(name, 'manzara');
      const sevkiyat = listImages(name, 'sevkiyat');
      const active = meta.active && manzara.includes(meta.active) ? meta.active : manzara[0] || null;
      const chosen = (meta.sevkiyat || []).filter((f) => sevkiyat.includes(f));
      for (const f of sevkiyat) if (chosen.length < 2 && !chosen.includes(f)) chosen.push(f);
      // Ana tasarımdaki iki çerçeve: ayrıca seçilir; seçilmemişse gönderi seçiminin ilk ikisi
      const kapak = (meta.kapak || []).filter((f) => sevkiyat.includes(f)).slice(0, 2);
      for (const f of [...chosen, ...sevkiyat]) if (kapak.length < 2 && !kapak.includes(f)) kapak.push(f);
      return { ...meta, enName: require('./english').englishName(titleTR(baseName(meta.name || name)), meta.en), active, manzara, sevkiyatFiles: sevkiyat, sevkiyat: chosen, kapak, credit: active ? meta.credits[active] || null : null };
    });
}

function getCity(name) {
  const c = listCities().find((x) => x.name === safeName(name));
  if (!c) throw new Error('Şehir bulunamadı: ' + name);
  return c;
}

module.exports = { baseName, titleTR, nextFreeName, safeName, cityDir, ensureCity, readMeta, writeMeta, listImages, listCities, getCity };
