// Paylaşılan şehirleri arşive taşır: Şehirler sayfasından kalkar, fotoğraflar küçültülerek saklanır.
const fs = require('fs');
const path = require('path');
const db = require('./db');
const cities = require('./cities');
const { shrinkBuffer } = require('./thumbs');

// Arşivde fotoğraflar 1080 px'e küçültülür (geri alınırsa paylaşım için hâlâ yeterli)
async function compact(name) {
  const meta = cities.readMeta(name);
  const dir = cities.cityDir(name);
  // Aktif olmayan eski manzaraları sil
  const mdir = path.join(dir, 'manzara');
  for (const f of fs.existsSync(mdir) ? fs.readdirSync(mdir) : []) {
    if (f !== meta.active) fs.rmSync(path.join(mdir, f), { force: true });
  }
  for (const sub of ['manzara', 'sevkiyat']) {
    const d = path.join(dir, sub);
    for (const f of fs.existsSync(d) ? fs.readdirSync(d) : []) {
      const p = path.join(d, f);
      try {
        const st = fs.statSync(p); if (!st.isFile() || st.size < 300e3) continue;
        const buf = await shrinkBuffer(p, 1080, 82);
        if (buf.length < st.size) { fs.writeFileSync(p + '.tmp', buf); fs.renameSync(p + '.tmp', p); }
      } catch { fs.rmSync(p + '.tmp', { force: true }); }
    }
  }
}

async function archiveCity(name, reason = 'paylasildi') {
  const meta = cities.readMeta(name);
  if (meta.archived) return;
  meta.archived = new Date().toISOString(); meta.archivedReason = reason;
  cities.writeMeta(name, meta);
  await compact(name).catch((e) => console.error('[arşiv]', e.message));
}

function restoreCity(name) {
  const meta = cities.readMeta(name);
  delete meta.archived; delete meta.archivedReason;
  cities.writeMeta(name, meta);
}

// Bir gönderi paylaşılınca: o şehrin bekleyen başka gönderisi yoksa arşivle
async function afterPublish(cityName) {
  try {
    const pending = db.prepare("SELECT COUNT(*) n FROM posts WHERE city=? AND status IN ('planlandi','paylasiliyor')").get(cityName).n;
    if (!pending) { await archiveCity(cityName); console.log(`[arşiv] ${cityName} arşive taşındı`); }
  } catch (e) { console.error('[arşiv]', e.message); }
}

module.exports = { archiveCity, restoreCity, afterPublish };
