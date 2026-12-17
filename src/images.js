// Ücretsiz görsel kaynaklarından şehir manzarası bulur ve klasöre indirir.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { keys } = require('./config');
const cities = require('./cities');
const { shrinkBuffer } = require('./thumbs');

// Wikimedia kuralı: tanımlayıcı User-Agent (site adresiyle) yoksa 429 veriyor
const UA = `LinaPost/1.1 (${process.env.PUBLIC_URL || 'https://paylasim.ozayprice.com'}; sevkiyat gorsel arama) node-fetch`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIN_W = 1080;

async function getJson(url, headers = {}) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA, ...headers } });
    if (r.status === 429 && i < 2) { await sleep(1500 * (i + 1)); continue; } // kısa bekleyip tekrar dene
    if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
    return r.json();
  }
}

async function fromUnsplash(q) {
  if (!keys.unsplash) return [];
  const j = await getJson(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&per_page=30&content_filter=high`,
    { Authorization: `Client-ID ${keys.unsplash}` });
  return j.results.filter((p) => p.width >= MIN_W).map((p) => ({
    id: 'unsplash:' + p.id,
    url: p.urls.raw + '&w=2400&q=90&fm=jpg',
    thumb: p.urls.small,
    source: 'Unsplash',
    ping: p.links.download_location, // Unsplash kuralı: indirmeyi bildir
    credit: `Fotoğraf: ${p.user.name} / Unsplash`,
    score: p.likes || 0,
  }));
}

async function fromPexels(q) {
  if (!keys.pexels) return [];
  const j = await getJson(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=40`,
    { Authorization: keys.pexels });
  return j.photos.filter((p) => p.width >= MIN_W).map((p) => ({
    id: 'pexels:' + p.id,
    url: p.src.original + '?auto=compress&w=2400',
    thumb: p.src.medium,
    source: 'Pexels',
    credit: `Fotoğraf: ${p.photographer} / Pexels`,
    score: 60 + Math.min(40, Math.round(p.width / 200)),
  }));
}

async function fromPixabay(q) {
  if (!keys.pixabay) return [];
  const j = await getJson(`https://pixabay.com/api/?key=${keys.pixabay}&q=${encodeURIComponent(q)}&image_type=photo&per_page=50&min_width=${MIN_W}&safesearch=true`);
  return j.hits.map((p) => ({
    id: 'pixabay:' + p.id,
    url: p.largeImageURL,
    thumb: p.webformatURL,
    source: 'Pixabay',
    credit: `Fotoğraf: ${p.user} / Pixabay`,
    score: p.likes || 0,
  }));
}

// Wikimedia Commons: serbest lisanslı fotoğraflar. Önce "Kaliteli/Seçkin" görseller,
// sonra genel arama (yüksek çözünürlük + harita/bayrak/logo gibi şeyler elenir).
async function wikimediaSearch(q, extra, limit = 50) {
  const url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6'
    + `&gsrlimit=${limit}&gsrsearch=${encodeURIComponent(q + ' filetype:bitmap ' + extra)}`
    + '&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1920';
  const j = await getJson(url);
  return Object.values((j.query && j.query.pages) || {});
}

const BAD_TITLE = /(map|harita|flag|bayrak|logo|coat[ _]of|arma|seal|diagram|plan|chart|grafik|stamp|pul|poster|book|kitap|portrait|portre|document|belge|\.svg|\.png)/i;
const OK_LIC = /^(cc0|public domain|pd|cc by(-sa)? [\d.]+)/i;

function wikiItem(p, score, minW) {
  const ii = p.imageinfo && p.imageinfo[0];
  if (!ii || ii.width < minW || ii.height < 1000) return null;
  if (BAD_TITLE.test(p.title || '')) return null;
  const md = ii.extmetadata || {};
  const lic = (md.LicenseShortName && md.LicenseShortName.value) || '';
  if (!OK_LIC.test(lic)) return null;
  const date = ((md.DateTimeOriginal && md.DateTimeOriginal.value) || '').match(/\b(1[89]\d\d)\b/);
  if (date && Number(date[1]) < 1990) return null;
  const artist = ((md.Artist && md.Artist.value) || 'Wikimedia').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const big = ii.thumburl || ii.url;
  const thumb = ii.thumburl ? ii.thumburl.replace(/\/\d+px-/, '/500px-') : big;
  const landscape = ii.width >= ii.height ? 10 : 0;
  return {
    id: 'wikimedia:' + p.pageid,
    url: big,
    thumb,
    credit: `Fotoğraf: ${artist} / Wikimedia Commons (${lic})`,
    source: 'Wikimedia',
    w: ii.width, h: ii.height,
    score: score + landscape + Math.min(10, Math.round(ii.width / 600)),
  };
}

async function fromWikimedia(q) {
  const tries = [
    [q, 'incategory:Featured_pictures_on_Wikimedia_Commons', 60, 1600],
    [q, 'incategory:Quality_images', 50, 1600],
    [q, '', 20, 2000],
  ];
  const results = [];
  for (const [qq, extra] of tries) { // sırayla: Wikimedia hız sınırına takılmasın
    try { results.push({ status: 'fulfilled', value: await wikimediaSearch(qq, extra) }); } catch (e) { results.push({ status: 'rejected', reason: e }); }
  }
  const out = [];
  results.forEach((r, i) => {
    if (r.status !== 'fulfilled') return;
    const [, , score, minW] = tries[i];
    r.value.forEach((p) => { const it = wikiItem(p, score, minW); if (it) out.push(it); });
  });
  if (!out.length && results.every((r) => r.status === 'rejected')) throw results[0].reason;
  return out;
}

// Pixabay kapatıldı (alakasız görseller getiriyordu)
const SOURCES = [fromUnsplash, fromPexels, fromWikimedia];

async function findCandidates(query) {
  const results = await Promise.allSettled(SOURCES.map((s) => s(query)));
  const errors = results.filter((r) => r.status === 'rejected').map((r) => r.reason.message);
  const list = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  return { list, errors };
}

// "İzmir" -> "Izmir": Wikimedia'da İngilizce/ASCII adla etiketlenmiş fotoğrafları da yakalar
function ascii(s) {
  const m = { 'İ': 'I', 'ı': 'i', 'Ş': 'S', 'ş': 's', 'Ğ': 'G', 'ğ': 'g', 'Ü': 'U', 'ü': 'u', 'Ö': 'O', 'ö': 'o', 'Ç': 'C', 'ç': 'c' };
  return s.replace(/[İıŞşĞğÜüÖöÇç]/g, (c) => m[c]);
}

function queriesFor(cityName, meta) {
  if (meta.query) return [meta.query];
  cityName = cities.baseName(cityName);
  const a = ascii(cityName);
  const qs = [cityName, `${cityName} manzara`, `${a} view`, `${a} skyline`, `${a} landscape`, `${a} city`];
  return [...new Set(qs)];
}

// Şehir için geniş aday listesi (tüm sorgular + tüm kaynaklar), 10 dk önbellekli
const cache = new Map();
async function candidatesFor(cityName, { fresh = false } = {}) {
  cities.ensureCity(cityName);
  const meta = cities.readMeta(cityName);
  const key = cityName + '|' + (meta.query || '');
  const hit = cache.get(key);
  if (!fresh && hit && Date.now() - hit.at < 10 * 60 * 1000) return hit;
  const results = [];
  for (const q of queriesFor(cityName, meta)) results.push(await findCandidates(q)); // sırayla: API limitlerine takılmasın
  const seen = new Set(); const list = []; const errors = new Set();
  results.forEach(({ list: l, errors: e }) => {
    e.forEach((x) => errors.add(x));
    l.forEach((c) => { if (!seen.has(c.id)) { seen.add(c.id); list.push(c); } });
  });
  list.sort((a, b) => b.score - a.score);
  const entry = { at: Date.now(), list: list.slice(0, 120), errors: [...errors] };
  cache.set(key, entry);
  return entry;
}

async function saveCandidate(cityName, picked) {
  const meta = cities.readMeta(cityName);
  const r = await fetch(picked.url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error('Görsel indirilemedi: ' + r.status);
  let buf = Buffer.from(await r.arrayBuffer());
  try { buf = await shrinkBuffer(buf, 2048, 88); } catch {}
  const file = `${picked.id.split(':')[0]}-${crypto.randomBytes(4).toString('hex')}.jpg`;
  fs.writeFileSync(path.join(cities.cityDir(cityName), 'manzara', file), buf);
  if (picked.ping && keys.unsplash) {
    fetch(picked.ping, { headers: { Authorization: `Client-ID ${keys.unsplash}` } }).catch(() => {});
  }
  if (!meta.used.includes(picked.id)) meta.used.push(picked.id);
  meta.credits[file] = picked.credit;
  meta.active = file;
  cities.writeMeta(cityName, meta);
  return { file, credit: picked.credit };
}

// Şehir için yeni (daha önce kullanılmamış) bir manzara indirir ve aktif yapar.
async function fetchNewLandscape(cityName) {
  const meta = (cities.ensureCity(cityName), cities.readMeta(cityName));
  let { list, errors } = await candidatesFor(cityName);
  let fresh = list.filter((c) => !meta.used.includes(c.id));
  if (!fresh.length) {
    ({ list, errors } = await candidatesFor(cityName, { fresh: true }));
    fresh = list.filter((c) => !meta.used.includes(c.id));
  }
  if (!fresh.length) throw new Error('Yeni görsel bulunamadı' + (errors.length ? ` (${errors.join(', ')})` : ''));
  // En iyi 15 arasından rastgele: hem kaliteli hem çeşitli
  const top = fresh.slice(0, 15);
  return saveCandidate(cityName, top[Math.floor(Math.random() * top.length)]);
}

// Galeriden seçilen adayı indir (yalnızca sunucunun bulduğu adaylar kabul edilir)
async function pickCandidate(cityName, id) {
  const { list } = await candidatesFor(cityName);
  const c = list.find((x) => x.id === id);
  if (!c) throw new Error('Aday bulunamadı, listeyi yenileyin');
  return saveCandidate(cityName, c);
}

module.exports = { fetchNewLandscape, findCandidates, candidatesFor, pickCandidate };
