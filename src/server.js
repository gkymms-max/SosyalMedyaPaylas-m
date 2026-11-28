const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cron = require('node-cron');
const cfg = require('./config');
const db = require('./db');
const cities = require('./cities');
const settings = require('./settings');
const { fetchNewLandscape } = require('./images');
const { renderCity } = require('./render');
const { publish, tick, buildCaption } = require('./publisher');
const { checkConnection } = require('./meta');

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/health', (req, res) => res.send('ok'));
// Instagram görseli buradan çeker: herkese açık, dosya adları rastgele
app.use('/cikti', express.static(cfg.RENDERS_DIR, { index: false }));

// Basit şifre koruması (Railway'de ADMIN_PASSWORD tanımlanmalı)
app.use((req, res, next) => {
  if (!cfg.ADMIN_PASSWORD) {
    // İnternette şifresiz panel açık kalmasın
    if (process.env.RAILWAY_ENVIRONMENT) return res.status(503).send('Panel kilitli: Railway Variables bölümüne ADMIN_PASSWORD ekleyin.');
    return next();
  }
  const [type, b64] = (req.headers.authorization || '').split(' ');
  const [u, ...p] = type === 'Basic' ? Buffer.from(b64 || '', 'base64').toString().split(':') : [];
  const eq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
  if (u !== undefined && eq(u, cfg.ADMIN_USER) && eq(p.join(':'), cfg.ADMIN_PASSWORD)) return next();
  res.set('WWW-Authenticate', 'Basic realm="Sosyal Paylasim"').status(401).send('Giriş gerekli');
});

app.use(express.static(path.join(__dirname, '..', 'public')));

const wrap = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((e) => res.status(400).json({ error: e.message }));
const IMG = /\.(jpe?g|png|webp)$/i;
const upload = multer({ dest: path.join(cfg.DATA_DIR, 'tmp'), limits: { fileSize: 25 * 1024 * 1024 } });

// ---- Şehirler ----
app.get('/api/sehirler', wrap((req, res) => res.json(cities.listCities())));

app.post('/api/sehirler', wrap(async (req, res) => {
  const name = cities.safeName(req.body.name);
  cities.ensureCity(name);
  let warning = null;
  if (!cities.getCity(name).active) {
    try { await fetchNewLandscape(name); } catch (e) { warning = e.message; }
  }
  res.json({ city: cities.getCity(name), warning });
}));

app.post('/api/sehirler/:name/yeni-gorsel', wrap(async (req, res) => res.json(await fetchNewLandscape(req.params.name))));

app.patch('/api/sehirler/:name', wrap((req, res) => {
  const meta = cities.readMeta(req.params.name);
  const c = cities.getCity(req.params.name);
  if (typeof req.body.ek === 'string') meta.ek = req.body.ek.trim().toLowerCase();
  if (typeof req.body.query === 'string') meta.query = req.body.query.trim();
  if (typeof req.body.active === 'string' && c.manzara.includes(req.body.active)) meta.active = req.body.active;
  if (Array.isArray(req.body.sevkiyat)) meta.sevkiyat = req.body.sevkiyat.filter((f) => c.sevkiyatFiles.includes(f)).slice(0, 2);
  cities.writeMeta(c.name, meta);
  res.json(cities.getCity(c.name));
}));

app.post('/api/sehirler/:name/sevkiyat', upload.array('files', 20), wrap((req, res) => {
  const dir = path.join(cities.ensureCity(req.params.name), 'sevkiyat');
  for (const f of req.files || []) {
    if (!IMG.test(f.originalname)) { fs.unlinkSync(f.path); continue; }
    const ext = path.extname(f.originalname).toLowerCase();
    fs.renameSync(f.path, path.join(dir, `${Date.now()}-${crypto.randomBytes(3).toString('hex')}${ext}`));
  }
  res.json(cities.getCity(req.params.name));
}));

app.delete('/api/sehirler/:name/:sub/:file', wrap((req, res) => {
  if (!['manzara', 'sevkiyat'].includes(req.params.sub) || !IMG.test(req.params.file)) throw new Error('Geçersiz');
  const p = path.join(cities.cityDir(req.params.name), req.params.sub, path.basename(req.params.file));
  if (fs.existsSync(p)) fs.unlinkSync(p);
  res.json(cities.getCity(req.params.name));
}));

app.get('/dosya/:name/:sub/:file', wrap((req, res) => {
  if (!['manzara', 'sevkiyat'].includes(req.params.sub)) throw new Error('Geçersiz');
  res.sendFile(path.join(cities.cityDir(req.params.name), req.params.sub, path.basename(req.params.file)));
}));

app.post('/api/onizleme/:name', wrap(async (req, res) => res.json({ file: await renderCity(req.params.name) })));
app.get('/api/aciklama/:name', wrap((req, res) => res.json({ caption: buildCaption(req.params.name) })));

// ---- Gönderiler ----
app.get('/api/gonderiler', wrap((req, res) => res.json(db.prepare('SELECT * FROM posts ORDER BY scheduled_at DESC LIMIT 200').all())));

app.post('/api/gonderiler', wrap(async (req, res) => {
  const city = cities.getCity(req.body.city);
  const when = new Date(req.body.scheduled_at);
  if (isNaN(when)) throw new Error('Tarih geçersiz');
  const platforms = (req.body.platforms || ['facebook', 'instagram']).filter((p) => ['facebook', 'instagram'].includes(p));
  if (!platforms.length) throw new Error('En az bir platform seçin');
  if (city.sevkiyat.length < 1) throw new Error(`${city.name}/sevkiyat klasörüne fotoğraf ekleyin`);
  const image = await renderCity(city.name);
  const caption = (req.body.caption || '').trim() || buildCaption(city.name);
  const r = db.prepare('INSERT INTO posts (city, scheduled_at, caption, platforms, image_file) VALUES (?,?,?,?,?)')
    .run(city.name, when.toISOString(), caption, platforms.join(','), image);
  res.json({ id: r.lastInsertRowid });
}));

app.post('/api/gonderiler/:id/yenile', wrap(async (req, res) => {
  const p = db.prepare('SELECT * FROM posts WHERE id=?').get(req.params.id);
  if (!p) throw new Error('Gönderi yok');
  const image = await renderCity(p.city);
  db.prepare('UPDATE posts SET image_file=? WHERE id=?').run(image, p.id);
  res.json({ file: image });
}));

app.patch('/api/gonderiler/:id', wrap((req, res) => {
  const p = db.prepare('SELECT * FROM posts WHERE id=?').get(req.params.id);
  if (!p) throw new Error('Gönderi yok');
  if (req.body.caption !== undefined) db.prepare('UPDATE posts SET caption=? WHERE id=?').run(String(req.body.caption), p.id);
  if (req.body.scheduled_at) db.prepare("UPDATE posts SET scheduled_at=?, status=CASE WHEN status='hata' THEN 'planlandi' ELSE status END WHERE id=?").run(new Date(req.body.scheduled_at).toISOString(), p.id);
  res.json(db.prepare('SELECT * FROM posts WHERE id=?').get(p.id));
}));

app.post('/api/gonderiler/:id/simdi', wrap(async (req, res) => res.json(await publish(Number(req.params.id)))));
app.delete('/api/gonderiler/:id', wrap((req, res) => { db.prepare('DELETE FROM posts WHERE id=?').run(req.params.id); res.json({ ok: true }); }));

// ---- Ayarlar ----
app.get('/api/ayarlar', wrap((req, res) => res.json({
  ...settings.get(),
  hasLogo: ['logo.png', 'logo.jpg', 'logo.webp'].some((f) => fs.existsSync(path.join(cfg.ASSETS_DIR, f))),
  sources: { unsplash: !!cfg.keys.unsplash, pexels: !!cfg.keys.pexels, pixabay: !!cfg.keys.pixabay, wikimedia: true },
  meta: { page: !!cfg.meta.pageId, ig: !!cfg.meta.igUserId, token: !!cfg.meta.pageToken, publicUrl: cfg.PUBLIC_URL || null },
})));
app.put('/api/ayarlar', wrap((req, res) => {
  const patch = {};
  if (typeof req.body.captionTemplate === 'string') patch.captionTemplate = req.body.captionTemplate;
  if (typeof req.body.addCredit === 'boolean') patch.addCredit = req.body.addCredit;
  res.json(settings.set(patch));
}));
app.post('/api/logo', upload.single('file'), wrap((req, res) => {
  if (!req.file || !/\.(png|jpe?g|webp)$/i.test(req.file.originalname)) throw new Error('PNG/JPG logo yükleyin');
  for (const f of ['logo.png', 'logo.jpg', 'logo.webp']) fs.rmSync(path.join(cfg.ASSETS_DIR, f), { force: true });
  const ext = path.extname(req.file.originalname).toLowerCase().replace('jpeg', 'jpg');
  fs.renameSync(req.file.path, path.join(cfg.ASSETS_DIR, 'logo' + ext));
  res.json({ ok: true });
}));
app.get('/api/meta-kontrol', wrap(async (req, res) => res.json(await checkConnection())));

cron.schedule('* * * * *', () => tick().catch((e) => console.error('[zamanlayıcı]', e)));

app.listen(cfg.PORT, () => {
  console.log(`Sosyal Paylaşım çalışıyor: http://localhost:${cfg.PORT}  (veri: ${cfg.DATA_DIR})`);
  if (!cfg.ADMIN_PASSWORD) console.warn('UYARI: ADMIN_PASSWORD tanımlı değil, panel şifresiz.');
});
