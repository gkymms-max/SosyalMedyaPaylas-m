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
const { fetchNewLandscape, candidatesFor, pickCandidate } = require('./images');
const { renderPost } = require('./render');
const { publish, tick, buildCaption } = require('./publisher');
const metaApi = require('./meta');
const { checkConnection } = metaApi;
const { thumb, shrinkBuffer } = require('./thumbs');
const { cleanup, usage } = require('./cleanup');

const compression = require('compression');
const app = express();
app.use(compression());
app.set('trust proxy', true);
// Her zaman güvenli (https) adrese yönlendir
app.use((req, res, next) => {
  if (req.headers['x-forwarded-proto'] === 'http') return res.redirect(301, 'https://' + req.headers.host + req.originalUrl);
  next();
});
app.use(express.json({ limit: '1mb' }));

app.get('/health', (req, res) => res.send('ok'));
app.get('/tiktok/durum', (req, res) => res.json({ ...require('./tiktok').status(), redirectUri: (cfg.PUBLIC_URL || `https://${req.headers.host}`) + '/tiktok/geri' }));
// Herkese açık yasal sayfalar (TikTok/Meta uygulama incelemesi için gerekli)
app.get(['/gizlilik', '/privacy'], (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'gizlilik.html')));
app.get(['/kosullar', '/terms'], (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'kosullar.html')));
// TikTok alan adı doğrulama dosyası (Ayarlar'dan kaydedilir)
const TT_VERIFY = path.join(cfg.DATA_DIR, 'tiktok-dogrulama.json');
app.get(/^\/(tiktok[\w-]*\.txt)$/, (req, res, next) => {
  try { const v = JSON.parse(fs.readFileSync(TT_VERIFY, 'utf8')); if (v.name === req.params[0]) return res.type('text/plain').send(v.content); } catch {}
  // Depodaki doğrulama dosyaları (gizli değildir)
  const f = path.join(__dirname, '..', 'dogrulama', req.params[0]);
  if (fs.existsSync(f)) return res.type('text/plain').send(fs.readFileSync(f, 'utf8'));
  next();
});
// Instagram görseli buradan çeker: herkese açık, dosya adları rastgele
app.use('/cikti', express.static(cfg.RENDERS_DIR, { index: false, maxAge: '7d', immutable: true }));

// Şifre koruması: giriş sayfası + imzalı çerez (Railway'de ADMIN_PASSWORD tanımlanmalı)
const SECRET = crypto.createHash('sha256').update('sp:' + cfg.ADMIN_USER + ':' + cfg.ADMIN_PASSWORD).digest();
const sign = (v) => v + '.' + crypto.createHmac('sha256', SECRET).update(v).digest('hex');
const eq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
function readCookie(req) {
  const m = (req.headers.cookie || '').match(/(?:^|;\s*)sp_oturum=([^;]+)/);
  if (!m) return false;
  const v = decodeURIComponent(m[1]); const i = v.lastIndexOf('.');
  if (i < 0 || !eq(sign(v.slice(0, i)), v)) return false;
  return Number(v.slice(0, i)) > Date.now();
}
app.use(express.urlencoded({ extended: false }));
for (const f of ['manifest.webmanifest', 'icon.svg']) app.get('/' + f, (req, res) => res.sendFile(path.join(__dirname, '..', 'public', f)));
app.use('/fonts', express.static(path.dirname(require.resolve('@fontsource/inter/files/inter-latin-400-normal.woff2')), { maxAge: '30d', immutable: true }));
app.get('/style.css', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'style.css')));
app.get('/giris', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'giris.html')));
app.post('/giris', (req, res) => {
  if (cfg.ADMIN_PASSWORD && eq(req.body.user || '', cfg.ADMIN_USER) && eq(req.body.password || '', cfg.ADMIN_PASSWORD)) {
    const exp = String(Date.now() + 30 * 24 * 3600 * 1000);
    res.set('Set-Cookie', `sp_oturum=${encodeURIComponent(sign(exp))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${30 * 24 * 3600}${req.secure || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`);
    return res.redirect('/');
  }
  res.redirect('/giris?hata=1');
});
app.get('/cikis', (req, res) => { res.set('Set-Cookie', 'sp_oturum=; Path=/; Max-Age=0'); res.redirect('/giris'); });
app.use((req, res, next) => {
  if (!cfg.ADMIN_PASSWORD) {
    // İnternette şifresiz panel açık kalmasın
    if (process.env.RAILWAY_ENVIRONMENT) return res.status(503).send('Panel kilitli: Railway Variables bölümüne ADMIN_PASSWORD ekleyin.');
    return next();
  }
  if (readCookie(req)) return next();
  if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'Giriş gerekli' });
  res.redirect('/giris');
});

app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: 0 }));

const wrap = (fn) => (req, res) => Promise.resolve().then(() => fn(req, res)).catch((e) => {
  if (e.code === 'ENOSPC') { try { cleanup(); } catch {} return res.status(507).json({ error: 'Disk doldu. Eski önizlemeler temizlendi, lütfen tekrar deneyin.' }); }
  res.status(400).json({ error: e.message });
});
const IMG = /\.(jpe?g|png|webp)$/i;
const upload = multer({ dest: path.join(cfg.DATA_DIR, 'tmp'), limits: { fileSize: 25 * 1024 * 1024 } });

// ---- Şehirler ----
app.get('/api/sehirler', wrap((req, res) => res.json(cities.listCities())));

app.post('/api/sehirler', wrap(async (req, res) => {
  // Aynı şehir zaten varsa ikinci sevkiyat için yeni klasör açılır (Ankara 2)
  const name = cities.nextFreeName(req.body.name);
  cities.ensureCity(name);
  let warning = null;
  if (!cities.getCity(name).active) {
    try { await fetchNewLandscape(name); } catch (e) { warning = e.message; }
  }
  res.json({ city: cities.getCity(name), warning });
}));

app.post('/api/sehirler/:name/yeni-gorsel', wrap(async (req, res) => res.json(await fetchNewLandscape(req.params.name))));

app.get('/api/sehirler/:name/adaylar', wrap(async (req, res) => {
  const { list, errors } = await candidatesFor(req.params.name, { fresh: req.query.yenile === '1' });
  const used = new Set(cities.readMeta(req.params.name).used);
  res.json({
    errors,
    list: list.map((c) => ({ id: c.id, thumb: c.thumb || c.url, source: c.source, credit: c.credit, w: c.w, h: c.h, used: used.has(c.id) })),
  });
}));

app.post('/api/sehirler/:name/sec', wrap(async (req, res) => res.json(await pickCandidate(req.params.name, String(req.body.id || '')))));

app.patch('/api/sehirler/:name', wrap((req, res) => {
  const meta = cities.readMeta(req.params.name);
  const c = cities.getCity(req.params.name);
  if (typeof req.body.ek === 'string') meta.ek = req.body.ek.trim().toLowerCase();
  if (typeof req.body.query === 'string') meta.query = req.body.query.trim();
  if (typeof req.body.en === 'string') meta.en = req.body.en.trim();
  if (typeof req.body.active === 'string' && c.manzara.includes(req.body.active)) meta.active = req.body.active;
  if (Array.isArray(req.body.kapak)) meta.kapak = req.body.kapak.filter((f) => c.sevkiyatFiles.includes(f)).slice(0, 2);
  if (Array.isArray(req.body.sevkiyat)) meta.sevkiyat = req.body.sevkiyat.filter((f) => c.sevkiyatFiles.includes(f)).slice(0, 9); // Instagram en fazla 10 görsel: 1 tasarım + 9 sevkiyat
  cities.writeMeta(c.name, meta);
  res.json(cities.getCity(c.name));
}));

app.post('/api/sehirler/:name/sevkiyat', upload.array('files', 20), wrap(async (req, res) => {
  const dir = path.join(cities.ensureCity(req.params.name), 'sevkiyat');
  try {
    for (const f of req.files || []) {
      if (!IMG.test(f.originalname)) continue;
      // Telefon fotoğrafları 5-10 MB olabiliyor: 2048 px'e küçültülüp kaydedilir (paylaşım için yeterli)
      let buf;
      try { buf = await shrinkBuffer(f.path, 2048, 88); } catch { buf = fs.readFileSync(f.path); }
      fs.writeFileSync(path.join(dir, `${Date.now()}-${crypto.randomBytes(3).toString('hex')}.jpg`), buf);
    }
  } finally {
    for (const f of req.files || []) fs.rmSync(f.path, { force: true });
  }
  res.json(cities.getCity(req.params.name));
}));

app.post('/api/sehirler/:name/arsiv', wrap(async (req, res) => {
  const { archiveCity, restoreCity } = require('./archive');
  const name = cities.getCity(req.params.name).name;
  if (req.body && req.body.geri) restoreCity(name); else await archiveCity(name, 'elle');
  res.json({ ok: true });
}));

// Şehir klasörünü tamamen sil (planlanmış gönderiler etkilenmez: görselleri ayrı saklanır)
app.delete('/api/sehirler/:name', wrap((req, res) => {
  const dir = cities.cityDir(req.params.name);
  if (path.dirname(dir) !== path.resolve(cfg.CITIES_DIR) || !fs.existsSync(dir)) throw new Error('Şehir bulunamadı');
  fs.rmSync(dir, { recursive: true, force: true });
  res.json({ ok: true });
}));

app.delete('/api/sehirler/:name/:sub/:file', wrap((req, res) => {
  if (!['manzara', 'sevkiyat'].includes(req.params.sub) || !IMG.test(req.params.file)) throw new Error('Geçersiz');
  const p = path.join(cities.cityDir(req.params.name), req.params.sub, path.basename(req.params.file));
  if (fs.existsSync(p)) fs.unlinkSync(p);
  res.json(cities.getCity(req.params.name));
}));

app.get('/dosya/:name/:sub/:file', wrap(async (req, res) => {
  if (!['manzara', 'sevkiyat'].includes(req.params.sub)) throw new Error('Geçersiz');
  const p = path.join(cities.cityDir(req.params.name), req.params.sub, path.basename(req.params.file));
  res.set('Cache-Control', 'private, max-age=604800, immutable');
  res.sendFile(req.query.w ? await thumb(p, req.query.w) : p);
}));
app.get('/kucuk/:file', wrap(async (req, res) => {
  const p = path.join(cfg.RENDERS_DIR, path.basename(req.params.file));
  res.set('Cache-Control', 'private, max-age=604800, immutable');
  res.sendFile(await thumb(p, req.query.w || 480));
}));

app.post('/api/onizleme/:name', wrap(async (req, res) => { const files = await renderPost(req.params.name); res.json({ file: files[0], files }); }));
app.get('/api/aciklama/:name', wrap((req, res) => res.json({ caption: buildCaption(req.params.name) })));

// ---- Gönderiler ----
app.get('/api/gonderiler', wrap((req, res) => res.json(db.prepare('SELECT * FROM posts ORDER BY scheduled_at DESC LIMIT 200').all())));

app.post('/api/gonderiler', wrap(async (req, res) => {
  const city = cities.getCity(req.body.city);
  const when = new Date(req.body.scheduled_at);
  if (isNaN(when)) throw new Error('Tarih geçersiz');
  const platforms = (req.body.platforms || ['facebook', 'instagram']).filter((p) => ['facebook', 'instagram', 'tiktok'].includes(p));
  if (!platforms.length) throw new Error('En az bir platform seçin');
  if (city.sevkiyat.length < 1) throw new Error(`${city.name}/sevkiyat klasörüne fotoğraf ekleyin`);
  const files = await renderPost(city.name);
  const caption = (req.body.caption || '').trim() || buildCaption(city.name);
  const r = db.prepare('INSERT INTO posts (city, scheduled_at, caption, platforms, image_file, extra_files) VALUES (?,?,?,?,?,?)')
    .run(city.name, when.toISOString(), caption, platforms.join(','), files[0], files.slice(1).join(',') || null);
  res.json({ id: r.lastInsertRowid });
}));

app.post('/api/gonderiler/:id/yenile', wrap(async (req, res) => {
  const p = db.prepare('SELECT * FROM posts WHERE id=?').get(req.params.id);
  if (!p) throw new Error('Gönderi yok');
  const files = await renderPost(p.city);
  db.prepare('UPDATE posts SET image_file=?, extra_files=? WHERE id=?').run(files[0], files.slice(1).join(',') || null, p.id);
  res.json({ file: files[0], files });
}));

app.patch('/api/gonderiler/:id', wrap(async (req, res) => {
  const p = db.prepare('SELECT * FROM posts WHERE id=?').get(req.params.id);
  if (!p) throw new Error('Gönderi yok');
  if (['paylasildi', 'paylasiliyor'].includes(p.status)) throw new Error('Paylaşılmış gönderi düzenlenemez');
  if (req.body.city && req.body.city !== p.city) {
    // Şehir değiştiyse tasarım yeni şehrin görselleriyle yeniden çizilir
    const city = cities.getCity(req.body.city);
    if (city.sevkiyat.length < 1) throw new Error(`${city.name}/sevkiyat klasörüne fotoğraf ekleyin`);
    const files = await renderPost(city.name);
    db.prepare('UPDATE posts SET city=?, image_file=?, extra_files=? WHERE id=?').run(city.name, files[0], files.slice(1).join(',') || null, p.id);
  }
  if (Array.isArray(req.body.platforms)) {
    const platforms = req.body.platforms.filter((x) => ['facebook', 'instagram', 'tiktok'].includes(x));
    if (!platforms.length) throw new Error('En az bir platform seçin');
    db.prepare('UPDATE posts SET platforms=? WHERE id=?').run(platforms.join(','), p.id);
  }
  if (req.body.scheduled_at && isNaN(new Date(req.body.scheduled_at))) throw new Error('Tarih geçersiz');
  if (req.body.caption !== undefined) db.prepare('UPDATE posts SET caption=? WHERE id=?').run(String(req.body.caption), p.id);
  if (req.body.scheduled_at) db.prepare("UPDATE posts SET scheduled_at=?, status=CASE WHEN status='hata' THEN 'planlandi' ELSE status END WHERE id=?").run(new Date(req.body.scheduled_at).toISOString(), p.id);
  res.json(db.prepare('SELECT * FROM posts WHERE id=?').get(p.id));
}));

// WhatsApp kanalı için: görseller WhatsApp ölçüsünde + hazır açıklama (resmi otomatik paylaşım yok, elle paylaşılır)
app.post('/api/gonderiler/:id/whatsapp', wrap(async (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(req.params.id));
  if (!post) return res.status(404).json({ error: 'Gönderi bulunamadı' });
  const fmt = req.body.format === 'dikey' ? 'dikey' : 'kare';
  let files = [post.image_file, ...String(post.extra_files || '').split(',')].filter(Boolean);
  if (!files.length || files.some((f) => !fs.existsSync(path.join(cfg.RENDERS_DIR, f)))) {
    // Eski gönderinin görselleri temizlenmişse yeniden çizilir
    files = await require('./render').renderPost(post.city);
    db.prepare('UPDATE posts SET image_file = ?, extra_files = ? WHERE id = ?').run(files[0], files.slice(1).join(','), post.id);
  }
  const out = [];
  for (const f of files) out.push(await require('./render').renderWhatsApp(f, fmt));
  res.json({ files: out, caption: require('./publisher').finalCaption(post), format: fmt });
}));
app.post('/api/gonderiler/:id/simdi', wrap(async (req, res) => res.json(await publish(Number(req.params.id)))));
app.delete('/api/gonderiler/:id', wrap((req, res) => { db.prepare('DELETE FROM posts WHERE id=?').run(req.params.id); res.json({ ok: true }); }));

// ---- Ayarlar ----
app.get('/api/ayarlar', wrap((req, res) => res.json({
  ...settings.get(),
  diskMB: usage(),
  hasLogo: ['logo.png', 'logo.jpg', 'logo.webp'].some((f) => fs.existsSync(path.join(cfg.ASSETS_DIR, f))),
  hasMusic: ['muzik.mp3', 'muzik.m4a', 'muzik.aac', 'muzik.wav'].some((f) => fs.existsSync(path.join(cfg.ASSETS_DIR, f))),
  sources: { unsplash: !!cfg.keys.unsplash, pexels: !!cfg.keys.pexels, pixabay: !!cfg.keys.pixabay, wikimedia: true },
  meta: (() => {
    const c = metaApi.creds();
    return { page: !!c.pageId, ig: !!c.igUserId, token: !!c.pageToken, via: c.via, pageName: c.pageName || null, igUsername: c.igUsername || null, appReady: metaApi.appReady(), publicUrl: cfg.PUBLIC_URL || null };
  })(),
})));
app.put('/api/ayarlar', wrap((req, res) => {
  const patch = {};
  if (typeof req.body.captionTemplate === 'string') patch.captionTemplate = req.body.captionTemplate;
  if (typeof req.body.addCredit === 'boolean') patch.addCredit = req.body.addCredit;
  if (['video', 'foto'].includes(req.body.tiktokFormat)) patch.tiktokFormat = req.body.tiktokFormat;
  res.json(settings.set(patch));
}));
app.post('/api/logo', upload.single('file'), wrap((req, res) => {
  if (!req.file || !/\.(png|jpe?g|webp)$/i.test(req.file.originalname)) throw new Error('PNG/JPG logo yükleyin');
  for (const f of ['logo.png', 'logo.jpg', 'logo.webp']) fs.rmSync(path.join(cfg.ASSETS_DIR, f), { force: true });
  const ext = path.extname(req.file.originalname).toLowerCase().replace('jpeg', 'jpg');
  fs.renameSync(req.file.path, path.join(cfg.ASSETS_DIR, 'logo' + ext));
  res.json({ ok: true });
}));
// TikTok videosu için müzik (kullanım hakkı olan bir dosya)
const MUSIC = ['muzik.mp3', 'muzik.m4a', 'muzik.aac', 'muzik.wav'];
app.post('/api/muzik', upload.single('file'), wrap((req, res) => {
  if (!req.file || !/\.(mp3|m4a|aac|wav)$/i.test(req.file.originalname)) { if (req.file) fs.rmSync(req.file.path, { force: true }); throw new Error('MP3, M4A veya WAV müzik dosyası yükleyin'); }
  for (const f of MUSIC) fs.rmSync(path.join(cfg.ASSETS_DIR, f), { force: true });
  fs.renameSync(req.file.path, path.join(cfg.ASSETS_DIR, 'muzik' + path.extname(req.file.originalname).toLowerCase()));
  res.json({ ok: true, name: req.file.originalname });
}));
app.delete('/api/muzik', wrap((req, res) => { for (const f of MUSIC) fs.rmSync(path.join(cfg.ASSETS_DIR, f), { force: true }); res.json({ ok: true }); }));
app.get('/logo', wrap((req, res) => {
  const f = ['logo.png', 'logo.jpg', 'logo.webp'].map((x) => path.join(cfg.ASSETS_DIR, x)).find((x) => fs.existsSync(x));
  if (!f) return res.status(404).end();
  res.sendFile(f);
}));
// ---- TikTok ile bağlan ----
const tiktok = require('./tiktok');
const ttRedirect = (req) => (cfg.PUBLIC_URL || `https://${req.headers.host}`) + '/tiktok/geri';
app.get('/tiktok/baglan', (req, res) => {
  if (!tiktok.appReady()) return res.redirect('/?tiktok=uygulama#ayarlar');
  const st = crypto.randomBytes(16).toString('hex'); oauthStates.set('tt:' + st, Date.now());
  res.redirect(tiktok.loginUrl(ttRedirect(req), st));
});
app.get('/tiktok/geri', async (req, res) => {
  const st = 'tt:' + String(req.query.state || ''); const t = oauthStates.get(st); oauthStates.delete(st);
  if (!t || Date.now() - t > 15 * 60 * 1000) return res.redirect('/?tiktok=hata&m=' + encodeURIComponent('Oturum süresi doldu, tekrar deneyin') + '#ayarlar');
  if (!req.query.code) return res.redirect('/?tiktok=iptal#ayarlar');
  try { await tiktok.connectFromCode(String(req.query.code), ttRedirect(req)); res.redirect('/?tiktok=ok#ayarlar'); }
  catch (e) { res.redirect('/?tiktok=hata&m=' + encodeURIComponent(e.message.slice(0, 200)) + '#ayarlar'); }
});
app.get('/api/tiktok', wrap(async (req, res) => {
  const c = tiktok.saved();
  const out = { appReady: tiktok.appReady(), connected: !!c, redirectUri: ttRedirect(req) };
  if (c) {
    Object.assign(out, { displayName: c.displayName, avatar: c.avatar, privacy: c.privacy || 'SELF_ONLY', disableComment: !!c.disableComment, autoMusic: c.autoMusic !== false });
    try { out.creator = await tiktok.creatorInfo(); } catch (e) { out.creatorError = e.message; }
  }
  try { out.verify = JSON.parse(fs.readFileSync(TT_VERIFY, 'utf8')).name; } catch {}
  res.json(out);
}));
app.put('/api/tiktok', wrap((req, res) => {
  const patch = {};
  if (['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'FOLLOWER_OF_CREATOR', 'SELF_ONLY'].includes(req.body.privacy)) patch.privacy = req.body.privacy;
  if (typeof req.body.disableComment === 'boolean') patch.disableComment = req.body.disableComment;
  if (typeof req.body.autoMusic === 'boolean') patch.autoMusic = req.body.autoMusic;
  res.json({ ok: !!tiktok.update(patch) });
}));
// TikTok önizleme: video (varsayılan) ya da dikey fotoğraflar
app.post('/api/tiktok/onizleme/:name', wrap(async (req, res) => {
  const { renderTikTokVideo, renderTikTok } = require('./render');
  if ((settings.get().tiktokFormat || 'video') === 'video') return res.json({ video: await renderTikTokVideo(req.params.name) });
  res.json({ files: await renderTikTok(req.params.name) });
}));
app.delete('/api/tiktok', wrap((req, res) => { tiktok.clearConnection(); res.json({ ok: true }); }));
app.post('/api/tiktok/dogrulama', wrap((req, res) => {
  const name = String(req.body.name || '').trim(); const content = String(req.body.content || '').trim();
  if (!/^tiktok[\w-]*\.txt$/.test(name) || !content || content.length > 500) throw new Error('Dosya adı tiktok....txt olmalı ve içerik dolu olmalı');
  fs.writeFileSync(TT_VERIFY, JSON.stringify({ name, content }));
  res.json({ ok: true, url: (cfg.PUBLIC_URL || `https://${req.headers.host}`) + '/' + name });
}));

// ---- Facebook ile bağlan ----
const oauthStates = new Map(); // state -> zaman
let pendingPages = null; // birden çok sayfa varsa seçim beklenir (anahtarlar yalnızca sunucuda)
const redirectUri = (req) => (cfg.PUBLIC_URL || `https://${req.headers.host}`) + '/meta/geri';
app.get('/meta/baglan', (req, res) => {
  if (!metaApi.appReady()) return res.redirect('/?meta=uygulama#ayarlar');
  const st = crypto.randomBytes(16).toString('hex');
  oauthStates.set(st, Date.now());
  res.redirect(metaApi.loginUrl(redirectUri(req), st));
});
app.get('/meta/geri', async (req, res) => {
  const st = String(req.query.state || '');
  const t = oauthStates.get(st); oauthStates.delete(st);
  if (!t || Date.now() - t > 15 * 60 * 1000) return res.redirect('/?meta=hata&m=' + encodeURIComponent('Oturum süresi doldu, tekrar deneyin') + '#ayarlar');
  if (!req.query.code) return res.redirect('/?meta=iptal#ayarlar');
  try {
    const pages = await metaApi.pagesFromCode(String(req.query.code), redirectUri(req));
    if (!pages.length) throw new Error('Yönettiğiniz bir Facebook sayfası bulunamadı (izin verirken sayfanızı seçtiğinizden emin olun)');
    if (pages.length === 1) { metaApi.saveConnection(pages[0]); return res.redirect('/?meta=ok#ayarlar'); }
    pendingPages = { at: Date.now(), pages };
    res.redirect('/?meta=sec#ayarlar');
  } catch (e) {
    res.redirect('/?meta=hata&m=' + encodeURIComponent(e.message.slice(0, 200)) + '#ayarlar');
  }
});
app.get('/api/meta/sayfalar', wrap((req, res) => {
  const ok = pendingPages && Date.now() - pendingPages.at < 30 * 60 * 1000;
  res.json(ok ? pendingPages.pages.map(({ pageToken, ...p }) => p) : []);
}));
app.post('/api/meta/sec', wrap((req, res) => {
  const p = pendingPages && pendingPages.pages.find((x) => x.pageId === String(req.body.pageId));
  if (!p) throw new Error('Sayfa bulunamadı, tekrar bağlanın');
  metaApi.saveConnection(p); pendingPages = null;
  res.json({ ok: true });
}));
app.delete('/api/meta', wrap((req, res) => { metaApi.clearConnection(); res.json({ ok: true }); }));
app.get('/api/meta-kontrol', wrap(async (req, res) => res.json(await checkConnection())));

// Yükleme hataları (ör. çok büyük dosya) düz metin yerine anlaşılır mesajla dönsün
app.use((err, req, res, next) => {
  if (err && err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Dosya çok büyük (en fazla 25 MB)' });
  if (err && err.code === 'ENOSPC') return res.status(507).json({ error: 'Disk doldu, lütfen birazdan tekrar deneyin' });
  res.status(500).json({ error: (err && err.message) || 'Hata' });
});

cron.schedule('* * * * *', () => tick().catch((e) => console.error('[zamanlayıcı]', e)));
// Disk temizliği: açılışta ve her saat
setTimeout(() => { try { cleanup(); } catch (e) { console.error('[temizlik]', e); } require('./cleanup').shrinkExisting().catch((e) => console.error('[temizlik]', e)); }, 5000);
cron.schedule('17 * * * *', () => { try { cleanup(); } catch (e) { console.error('[temizlik]', e); } });

app.listen(cfg.PORT, () => {
  console.log(`Sosyal Paylaşım çalışıyor: http://localhost:${cfg.PORT}  (veri: ${cfg.DATA_DIR})`);
  if (!cfg.ADMIN_PASSWORD) console.warn('UYARI: ADMIN_PASSWORD tanımlı değil, panel şifresiz.');
});
