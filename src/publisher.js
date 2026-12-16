const db = require('./db');
const cities = require('./cities');
const settings = require('./settings');
const { renderPost, renderTikTok, renderTikTokVideo } = require('./render');
const tiktok = require('./tiktok');
const { postFacebook, postInstagram } = require('./meta');
const { cityHeadline } = require('./turkish');
const { englishName } = require('./english');

function buildCaption(cityName, template) {
  const c = cities.getCity(cityName);
  const tpl = template ?? settings.get().captionTemplate;
  const en = englishName(cities.titleTR(cities.baseName(c.name)), c.en);
  return tpl
    .replaceAll('{City}', en)
    .replaceAll('{CITY}', en.toUpperCase())
    .replaceAll('{SEHIR_EK}', cityHeadline(cities.baseName(c.name), c.ek))
    .replaceAll('{Sehir}', cities.titleTR(cities.baseName(c.name)))
    .replaceAll('{SEHIR}', cities.baseName(c.name).toLocaleUpperCase('tr-TR'))
    .replaceAll('{sehir_etiket}', cities.baseName(c.name).toLocaleLowerCase('tr-TR').replace(/\s+/g, ''));
}

function finalCaption(post) {
  let text = post.caption;
  if (settings.get().addCredit) {
    try {
      const c = cities.getCity(post.city);
      if (c.credit && !text.includes(c.credit)) text += `\n\n${c.credit}`;
    } catch {}
  }
  return text;
}

async function publish(postId) {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(postId);
  if (!post) throw new Error('Gönderi yok');
  db.prepare("UPDATE posts SET status='paylasiliyor', error=NULL WHERE id=?").run(post.id);
  const errors = [];
  try {
    let images = post.image_file ? [post.image_file, ...(post.extra_files ? post.extra_files.split(',') : [])] : null;
    if (!images) {
      images = await renderPost(post.city);
      db.prepare('UPDATE posts SET image_file=?, extra_files=? WHERE id=?').run(images[0], images.slice(1).join(',') || null, post.id);
    }
    const image = images;
    const caption = finalCaption(post);
    const platforms = post.platforms.split(',');
    if (platforms.includes('facebook') && !post.fb_post_id) {
      try { db.prepare('UPDATE posts SET fb_post_id=? WHERE id=?').run(await postFacebook(image, caption), post.id); }
      catch (e) { errors.push('Facebook: ' + e.message); }
    }
    if (platforms.includes('instagram') && !post.ig_media_id) {
      try { db.prepare('UPDATE posts SET ig_media_id=? WHERE id=?').run(await postInstagram(image, caption), post.id); }
      catch (e) { errors.push('Instagram: ' + e.message); }
    }
    if (platforms.includes('tiktok') && !post.tt_publish_id) {
      try {
        // TikTok'a özel: varsayılan hareketli video (1080x1920); ayarlardan fotoğraf gönderisi de seçilebilir
        if ((settings.get().tiktokFormat || 'video') === 'video') {
          const v = await renderTikTokVideo(post.city);
          db.prepare('UPDATE posts SET tiktok_files=? WHERE id=?').run(v, post.id);
          db.prepare('UPDATE posts SET tt_publish_id=? WHERE id=?').run(await tiktok.postVideo(v, caption), post.id);
        } else {
          const tt = await renderTikTok(post.city);
          db.prepare('UPDATE posts SET tiktok_files=? WHERE id=?').run(tt.join(','), post.id);
          db.prepare('UPDATE posts SET tt_publish_id=? WHERE id=?').run(await tiktok.postPhotos(tt, caption), post.id);
        }
      } catch (e) { errors.push('TikTok: ' + e.message); }
    }
  } catch (e) { errors.push(e.message); }
  db.prepare('UPDATE posts SET status=?, error=? WHERE id=?')
    .run(errors.length ? 'hata' : 'paylasildi', errors.join(' | ') || null, post.id);
  if (!errors.length) await require('./archive').afterPublish(post.city);
  return { ok: !errors.length, errors };
}

let running = false;
async function tick() {
  if (running) return; running = true;
  try {
    const due = db.prepare("SELECT id FROM posts WHERE status='planlandi' AND scheduled_at <= ? ORDER BY scheduled_at").all(new Date().toISOString());
    for (const { id } of due) {
      const r = await publish(id);
      console.log(`[paylaşım] #${id}`, r.ok ? 'tamam' : r.errors.join(' | '));
    }
  } finally { running = false; }
}

module.exports = { publish, tick, buildCaption, finalCaption };
