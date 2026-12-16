const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const { DATA_DIR } = require('./config');

fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(path.join(DATA_DIR, 'veri.db'));
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  city TEXT NOT NULL,
  scheduled_at TEXT NOT NULL,          -- ISO UTC
  caption TEXT NOT NULL DEFAULT '',
  platforms TEXT NOT NULL DEFAULT 'facebook,instagram',
  image_file TEXT,                     -- cikti/ altındaki dosya
  status TEXT NOT NULL DEFAULT 'planlandi', -- planlandi | paylasiliyor | paylasildi | hata
  fb_post_id TEXT,
  ig_media_id TEXT,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

// Kaydırmalı paylaşım: ana tasarımdan sonraki sevkiyat sayfaları (virgülle ayrılmış dosya adları)
if (!db.prepare('PRAGMA table_info(posts)').all().some((c) => c.name === 'extra_files')) {
  db.exec('ALTER TABLE posts ADD COLUMN extra_files TEXT');
}
// TikTok: dikey (1080x1920) görseller ve paylaşım kimliği
for (const col of ['tiktok_files', 'tt_publish_id']) {
  if (!db.prepare('PRAGMA table_info(posts)').all().some((c) => c.name === col)) db.exec(`ALTER TABLE posts ADD COLUMN ${col} TEXT`);
}

module.exports = db;
