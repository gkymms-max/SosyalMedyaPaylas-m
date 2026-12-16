// Diskin dolmaması için düzenli temizlik (Railway diski küçük):
// - cikti/: hiçbir gönderide kullanılmayan önizlemeler (1 saatten eski) ve 30 günden eski paylaşılmış gönderi görselleri
// - onbellek/: 3 günden eski küçük resimler (gerektiğinde yeniden üretilir)
// - tmp/: yarım kalmış yüklemeler
const fs = require('fs');
const path = require('path');
const db = require('./db');
const { DATA_DIR, RENDERS_DIR } = require('./config');

const HOUR = 3600 * 1000, DAY = 24 * HOUR;

function sweep(dir, shouldDelete) {
  let n = 0, bytes = 0;
  if (!fs.existsSync(dir)) return { n, bytes };
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    try {
      const st = fs.statSync(p);
      if (!st.isFile() || !shouldDelete(f, st)) continue;
      fs.unlinkSync(p); n++; bytes += st.size;
    } catch {}
  }
  return { n, bytes };
}

function cleanup() {
  const now = Date.now();
  const keep = new Set(); const old = new Set();
  for (const p of db.prepare('SELECT image_file, extra_files, tiktok_files, status, scheduled_at FROM posts').all()) {
    const files = [p.image_file, ...(p.extra_files ? p.extra_files.split(',') : []), ...(p.tiktok_files ? p.tiktok_files.split(',') : [])].filter(Boolean);
    const expired = p.status === 'paylasildi' && now - new Date(p.scheduled_at).getTime() > 30 * DAY;
    files.forEach((f) => (expired ? old : keep).add(f));
  }
  const r1 = sweep(RENDERS_DIR, (f, st) => !keep.has(f) && (old.has(f) || now - st.mtimeMs > HOUR));
  const r2 = sweep(path.join(DATA_DIR, 'onbellek'), (f, st) => now - st.atimeMs > 3 * DAY && now - st.mtimeMs > 3 * DAY);
  const r3 = sweep(path.join(DATA_DIR, 'tmp'), (f, st) => now - st.mtimeMs > HOUR);
  const n = r1.n + r2.n + r3.n, mb = (r1.bytes + r2.bytes + r3.bytes) / 1e6;
  if (n) console.log(`[temizlik] ${n} dosya silindi, ${mb.toFixed(1)} MB boşaldı`);
  return { files: n, mb: Math.round(mb * 10) / 10 };
}

// Kullanılan alan (panelde göstermek için)
function usage() {
  let bytes = 0;
  const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else try { bytes += fs.statSync(p).size; } catch {} } };
  try { walk(DATA_DIR); } catch {}
  return Math.round(bytes / 1e5) / 10; // MB
}

// Daha önce küçültülmeden kaydedilmiş büyük fotoğrafları (1,5 MB üstü) yerinde küçült
async function shrinkExisting() {
  const { shrinkBuffer } = require('./thumbs');
  const root = path.join(DATA_DIR, 'sehirler'); let saved = 0, n = 0;
  if (!fs.existsSync(root)) return;
  for (const city of fs.readdirSync(root)) for (const sub of ['manzara', 'sevkiyat']) {
    const dir = path.join(root, city, sub);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      try {
        const st = fs.statSync(p);
        if (!st.isFile() || st.size < 1.5e6) continue;
        const buf = await shrinkBuffer(p, 2048, 88);
        if (buf.length >= st.size) continue;
        fs.writeFileSync(p + '.tmp', buf); fs.renameSync(p + '.tmp', p);
        saved += st.size - buf.length; n++;
      } catch (e) { fs.rmSync(p + '.tmp', { force: true }); }
    }
  }
  if (n) console.log(`[temizlik] ${n} büyük fotoğraf küçültüldü, ${(saved / 1e6).toFixed(1)} MB boşaldı`);
}

module.exports = { cleanup, usage, shrinkExisting };
