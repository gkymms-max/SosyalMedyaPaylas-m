// Ücretsiz görsel kaynaklarından şehir manzarası bulur ve klasöre indirir.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { keys } = require('./config');
const cities = require('./cities');

const UA = 'SosyalPaylasim/1.0 (image fetcher)';
const MIN_W = 1080;

async function getJson(url, headers = {}) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, ...headers } });
  if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}`);
  return r.json();
}

async function fromUnsplash(q) {
  if (!keys.unsplash) return [];
  const j = await getJson(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&per_page=30&content_filter=high`,
    { Authorization: `Client-ID ${keys.unsplash}` });
  return j.results.filter((p) => p.width >= MIN_W).map((p) => ({
    id: 'unsplash:' + p.id,
    url: p.urls.raw + '&w=2400&q=90&fm=jpg',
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
    credit: `Fotoğraf: ${p.user} / Pixabay`,
    score: p.likes || 0,
  }));
}

// Wikimedia Commons: yalnızca topluluğun "Kaliteli görsel" seçtiği fotoğraflar ve serbest lisanslar
async function wikimediaSearch(q, extra) {
  const url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=50'
    + `&gsrsearch=${encodeURIComponent(q + ' filetype:bitmap ' + extra)}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=2400`;
  const j = await getJson(url);
  return Object.values((j.query && j.query.pages) || {});
}

async function fromWikimedia(q) {
  const ok = /^(cc0|public domain|pd|cc by(-sa)? [\d.]+)/i;
  const pages = (await wikimediaSearch(q, 'incategory:Quality_images'))
    .concat(await wikimediaSearch(q, 'incategory:Featured_pictures_on_Wikimedia_Commons'));
  const seen = new Set();
  return pages.map((p) => {
    if (seen.has(p.pageid)) return null; seen.add(p.pageid);
    const ii = p.imageinfo && p.imageinfo[0];
    if (!ii || ii.width < 2000 || ii.height < 1300) return null;
    const md = ii.extmetadata || {};
    const lic = (md.LicenseShortName && md.LicenseShortName.value) || '';
    if (!ok.test(lic)) return null;
    // Eski/tarihi fotoğrafları ele (1990 öncesi)
    const date = ((md.DateTimeOriginal && md.DateTimeOriginal.value) || '').match(/\b(1[89]\d\d)\b/);
    if (date && Number(date[1]) < 1990) return null;
    const artist = ((md.Artist && md.Artist.value) || 'Wikimedia').replace(/<[^>]+>/g, '').trim();
    return {
      id: 'wikimedia:' + p.pageid,
      url: ii.thumburl || ii.url,
      credit: `Fotoğraf: ${artist} / Wikimedia Commons (${lic})`,
      score: 30,
    };
  }).filter(Boolean);
}

const SOURCES = [fromUnsplash, fromPexels, fromPixabay, fromWikimedia];

async function findCandidates(query) {
  const results = await Promise.allSettled(SOURCES.map((s) => s(query)));
  const errors = results.filter((r) => r.status === 'rejected').map((r) => r.reason.message);
  const list = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  return { list, errors };
}

// Şehir için yeni (daha önce kullanılmamış) bir manzara indirir ve aktif yapar.
async function fetchNewLandscape(cityName) {
  cities.ensureCity(cityName);
  const meta = cities.readMeta(cityName);
  const queries = meta.query ? [meta.query] : [cityName, `${cityName} landscape`, `${cityName} city`];
  let picked = null; let errors = [];
  for (const q of queries) {
    const { list, errors: e } = await findCandidates(q);
    errors = errors.concat(e);
    const fresh = list.filter((c) => !meta.used.includes(c.id));
    if (fresh.length) {
      // En beğenilen ilk 10 arasından rastgele seç: hem kaliteli hem çeşitli
      fresh.sort((a, b) => b.score - a.score);
      const top = fresh.slice(0, 10);
      picked = top[Math.floor(Math.random() * top.length)];
      break;
    }
  }
  if (!picked) throw new Error('Yeni görsel bulunamadı' + (errors.length ? ` (${errors.join(', ')})` : ''));

  const r = await fetch(picked.url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error('Görsel indirilemedi: ' + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  const file = `${picked.id.split(':')[0]}-${crypto.randomBytes(4).toString('hex')}.jpg`;
  fs.writeFileSync(path.join(cities.cityDir(cityName), 'manzara', file), buf);
  if (picked.ping && keys.unsplash) {
    fetch(picked.ping, { headers: { Authorization: `Client-ID ${keys.unsplash}` } }).catch(() => {});
  }

  meta.used.push(picked.id);
  meta.credits[file] = picked.credit;
  meta.active = file;
  cities.writeMeta(cityName, meta);
  return { file, credit: picked.credit };
}

module.exports = { fetchNewLandscape, findCandidates };
