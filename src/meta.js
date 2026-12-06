// Facebook Sayfası ve Instagram (İşletme/İçerik Üreticisi) hesabına paylaşım — Meta Graph API
const fs = require('fs');
const path = require('path');
const { meta, PUBLIC_URL, RENDERS_DIR, DATA_DIR } = require('./config');

// "Facebook ile bağlan" ile kaydedilen bağlantı (sunucudaki kalıcı diskte durur);
// yoksa Railway değişkenleri (META_PAGE_ID vb.) kullanılır.
const STORE = path.join(DATA_DIR, 'meta-baglanti.json');
function saved() { try { return JSON.parse(fs.readFileSync(STORE, 'utf8')); } catch { return null; } }
function creds() {
  const s = saved();
  if (s && s.pageToken) return { ...s, via: 'facebook' };
  return { pageId: meta.pageId, pageToken: meta.pageToken, igUserId: meta.igUserId, via: meta.pageToken ? 'env' : null };
}
function saveConnection(c) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STORE, JSON.stringify({ ...c, connectedAt: new Date().toISOString() }, null, 2), { mode: 0o600 });
}
function clearConnection() { fs.rmSync(STORE, { force: true }); }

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
  const meta = creds();
  if (!meta.pageId || !meta.pageToken) throw new Error('Facebook ayarları eksik (META_PAGE_ID / META_PAGE_TOKEN)');
  const form = new FormData();
  form.append('source', new Blob([fs.readFileSync(path.join(RENDERS_DIR, imageFile))], { type: 'image/jpeg' }), imageFile);
  form.append('message', caption);
  form.append('access_token', meta.pageToken);
  const j = await graph('POST', `/${meta.pageId}/photos`, {}, form);
  return j.post_id || j.id;
}

async function postInstagram(imageFile, caption) {
  const meta = creds();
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
  const meta = creds();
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

// ---- Facebook ile giriş (OAuth) ----
const SCOPES = 'pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish,business_management';
function loginUrl(redirectUri, state) {
  const u = new URL(`https://www.facebook.com/${meta.graphVersion}/dialog/oauth`);
  u.searchParams.set('client_id', meta.appId);
  u.searchParams.set('redirect_uri', redirectUri);
  u.searchParams.set('state', state);
  // İşletme uygulamalarında izinler "yapılandırma" ile verilir; yoksa klasik izin listesi
  if (meta.configId) u.searchParams.set('config_id', meta.configId);
  else u.searchParams.set('scope', SCOPES);
  u.searchParams.set('response_type', 'code');
  return u.toString();
}
// Kodu uzun süreli kullanıcı anahtarına çevirir, yönetilen sayfaları (ve bağlı Instagram'ı) döndürür.
// Uzun süreli kullanıcı anahtarından alınan sayfa anahtarlarının süresi dolmaz.
async function pagesFromCode(code, redirectUri) {
  const short = await graph('GET', '/oauth/access_token', { client_id: meta.appId, client_secret: meta.appSecret, redirect_uri: redirectUri, code });
  const long = await graph('GET', '/oauth/access_token', { grant_type: 'fb_exchange_token', client_id: meta.appId, client_secret: meta.appSecret, fb_exchange_token: short.access_token });
  const j = await graph('GET', '/me/accounts', { access_token: long.access_token, fields: 'id,name,access_token,picture{url},instagram_business_account{id,username}', limit: 100 });
  return (j.data || []).map((p) => ({
    pageId: p.id, pageName: p.name, pageToken: p.access_token,
    picture: p.picture && p.picture.data && p.picture.data.url,
    igUserId: p.instagram_business_account ? p.instagram_business_account.id : '',
    igUsername: p.instagram_business_account ? p.instagram_business_account.username : '',
  }));
}

module.exports = { postFacebook, postInstagram, checkConnection, creds, saveConnection, clearConnection, loginUrl, pagesFromCode, appReady: () => !!(meta.appId && meta.appSecret) };
