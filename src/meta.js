// Facebook Sayfası ve Instagram (İşletme/İçerik Üreticisi) hesabına paylaşım — Meta Graph API
const fs = require('fs');
const path = require('path');
const { meta, PUBLIC_URL, RENDERS_DIR } = require('./config');

const G = `https://graph.facebook.com/${meta.graphVersion}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function graph(method, pathPart, params = {}, body) {
  const url = new URL(G + pathPart);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const r = await fetch(url, { method, body });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`Meta: ${(j.error && j.error.message) || r.status}`);
  return j;
}

async function postFacebook(imageFile, caption) {
  if (!meta.pageId || !meta.pageToken) throw new Error('Facebook ayarları eksik (META_PAGE_ID / META_PAGE_TOKEN)');
  const form = new FormData();
  form.append('source', new Blob([fs.readFileSync(path.join(RENDERS_DIR, imageFile))], { type: 'image/jpeg' }), imageFile);
  form.append('message', caption);
  form.append('access_token', meta.pageToken);
  const j = await graph('POST', `/${meta.pageId}/photos`, {}, form);
  return j.post_id || j.id;
}

async function postInstagram(imageFile, caption) {
  if (!meta.igUserId || !meta.pageToken) throw new Error('Instagram ayarları eksik (META_IG_USER_ID / META_PAGE_TOKEN)');
  if (!PUBLIC_URL) throw new Error('Instagram için PUBLIC_URL gerekli (görselin internetten erişilebilir adresi)');
  const tok = { access_token: meta.pageToken };
  const container = await graph('POST', `/${meta.igUserId}/media`, { ...tok, image_url: `${PUBLIC_URL}/cikti/${imageFile}`, caption });
  for (let i = 0; i < 30; i++) {
    const s = await graph('GET', `/${container.id}`, { ...tok, fields: 'status_code' });
    if (s.status_code === 'FINISHED') break;
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error('Instagram görseli işleyemedi: ' + s.status_code);
    await sleep(2000);
  }
  const pub = await graph('POST', `/${meta.igUserId}/media_publish`, { ...tok, creation_id: container.id });
  return pub.id;
}

// Ayarlar ekranı için: token geçerli mi, hangi sayfa/hesap?
async function checkConnection() {
  const out = { facebook: null, instagram: null };
  try {
    const p = await graph('GET', `/${meta.pageId}`, { access_token: meta.pageToken, fields: 'name' });
    out.facebook = { ok: true, name: p.name };
  } catch (e) { out.facebook = { ok: false, error: e.message }; }
  try {
    const u = await graph('GET', `/${meta.igUserId}`, { access_token: meta.pageToken, fields: 'username' });
    out.instagram = { ok: true, name: '@' + u.username };
  } catch (e) { out.instagram = { ok: false, error: e.message }; }
  return out;
}

module.exports = { postFacebook, postInstagram, checkConnection };
