// TikTok fotoğraf gönderisi (Content Posting API, Direct Post, PULL_FROM_URL)
// Uygulama TikTok incelemesinden geçene kadar yalnızca "Sadece ben" (SELF_ONLY) gizliliğiyle paylaşılabilir.
const fs = require('fs');
const path = require('path');
const { DATA_DIR, PUBLIC_URL } = require('./config');

// Yapıştırırken gelen boşluk/tırnak/satır sonu temizlenir
const clean = (v) => String(v || '').trim().replace(/^["']|["']$/g, '').trim();
const KEY = () => clean(process.env.TIKTOK_CLIENT_KEY);
const SECRET = () => clean(process.env.TIKTOK_CLIENT_SECRET);
const STORE = path.join(DATA_DIR, 'tiktok-baglanti.json');
const API = 'https://open.tiktokapis.com';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const appReady = () => !!(KEY() && SECRET());
function saved() { try { return JSON.parse(fs.readFileSync(STORE, 'utf8')); } catch { return null; } }
function save(c) { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(STORE, JSON.stringify(c, null, 2), { mode: 0o600 }); }
function clearConnection() { fs.rmSync(STORE, { force: true }); }
function update(patch) { const c = saved(); if (c) save({ ...c, ...patch }); return saved(); }

function loginUrl(redirectUri, state) {
  const u = new URL('https://www.tiktok.com/v2/auth/authorize/');
  u.searchParams.set('client_key', KEY());
  u.searchParams.set('scope', 'user.info.basic,video.publish');
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('redirect_uri', redirectUri);
  u.searchParams.set('state', state);
  return u.toString();
}

async function tokenRequest(params) {
  const r = await fetch(API + '/v2/oauth/token/', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_key: KEY(), client_secret: SECRET(), ...params }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error || !j.access_token) throw new Error('TikTok: ' + (j.error_description || j.error || r.status));
  return {
    accessToken: j.access_token, refreshToken: j.refresh_token, openId: j.open_id,
    expiresAt: Date.now() + (j.expires_in || 86400) * 1000,
    refreshExpiresAt: Date.now() + (j.refresh_expires_in || 31536000) * 1000,
  };
}

// Erişim anahtarı 24 saatte biter: süresi yaklaştıysa yenilenir
async function token() {
  const c = saved();
  if (!c) throw new Error('TikTok hesabı bağlı değil (Ayarlar > TikTok ile bağlan)');
  if (Date.now() < c.expiresAt - 10 * 60 * 1000) return c.accessToken;
  const t = await tokenRequest({ grant_type: 'refresh_token', refresh_token: c.refreshToken });
  update(t);
  return t.accessToken;
}

async function api(pathPart, body, tok) {
  const r = await fetch(API + pathPart, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + (tok || await token()), 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify(body || {}),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || (j.error && j.error.code && j.error.code !== 'ok')) {
    const e = new Error('TikTok: ' + ((j.error && j.error.code) ? `[${j.error.code}] ` : '') + ((j.error && j.error.message) || r.status));
    e.code = j.error && j.error.code; throw e;
  }
  return j.data || {};
}

// Onaylanmamış (denetimden geçmemiş) uygulama sadece "Sadece ben" paylaşabilir:
// herkese açık seçiliyse bu hatada otomatik olarak SELF_ONLY ile tekrar dener.
async function initPost(pathPart, body) {
  try { return await api(pathPart, body); } catch (e) {
    const unaudited = /unaudited|integration guidelines|privacy_level/i.test(String(e.code) + ' ' + e.message);
    if (!unaudited || body.post_info.privacy_level === 'SELF_ONLY') throw e;
    body.post_info.privacy_level = 'SELF_ONLY';
    return api(pathPart, body);
  }
}

async function userInfo(tok) {
  const r = await fetch(API + '/v2/user/info/?fields=open_id,display_name,avatar_url', { headers: { Authorization: 'Bearer ' + tok } });
  const j = await r.json().catch(() => ({}));
  return (j.data && j.data.user) || {};
}

async function connectFromCode(code, redirectUri) {
  const t = await tokenRequest({ grant_type: 'authorization_code', code, redirect_uri: redirectUri });
  const u = await userInfo(t.accessToken).catch(() => ({}));
  save({ ...t, displayName: u.display_name || null, avatar: u.avatar_url || null, privacy: 'SELF_ONLY', connectedAt: new Date().toISOString() });
}

// Hesabın izin verdiği gizlilik seçenekleri ve kısıtlar (TikTok kuralı: paylaşmadan önce sorulmalı)
async function creatorInfo() {
  const d = await api('/v2/post/publish/creator_info/query/');
  return {
    nickname: d.creator_nickname, username: d.creator_username, avatar: d.creator_avatar_url,
    privacyOptions: d.privacy_level_options || [], commentDisabled: !!d.comment_disabled,
  };
}

// images: cikti/ altındaki dosya adları (1080x1920). Herkese açık adresten TikTok kendisi çeker.
async function postPhotos(images, caption, base = PUBLIC_URL) {
  const c = saved();
  if (!c) throw new Error('TikTok hesabı bağlı değil');
  if (!base) throw new Error('PUBLIC_URL tanımlı değil');
  const info = await creatorInfo();
  let privacy = c.privacy || 'SELF_ONLY';
  if (info.privacyOptions.length && !info.privacyOptions.includes(privacy)) privacy = info.privacyOptions.includes('SELF_ONLY') ? 'SELF_ONLY' : info.privacyOptions[0];
  const lines = caption.split('\n').map((s) => s.trim()).filter(Boolean);
  const title = (lines[0] || '').slice(0, 90);
  const d = await initPost('/v2/post/publish/content/init/', {
    post_info: {
      title, description: caption.slice(0, 4000), privacy_level: privacy,
      disable_comment: !!c.disableComment || info.commentDisabled, auto_add_music: c.autoMusic !== false,
      brand_content_toggle: false, brand_organic_toggle: false,
    },
    source_info: { source: 'PULL_FROM_URL', photo_cover_index: 0, photo_images: images.slice(0, 35).map((f) => `${base}/cikti/${encodeURIComponent(f)}`) },
    post_mode: 'DIRECT_POST', media_type: 'PHOTO',
  });
  const id = d.publish_id;
  // TikTok işlemeyi bitirene kadar bekle (en fazla ~2 dk)
  for (let i = 0; i < 24; i++) {
    await sleep(5000);
    const s = await api('/v2/post/publish/status/fetch/', { publish_id: id }).catch(() => null);
    if (!s) continue;
    if (s.status === 'PUBLISH_COMPLETE') return id;
    if (s.status === 'FAILED') throw new Error('TikTok paylaşımı başarısız: ' + (s.fail_reason || 'bilinmiyor'));
  }
  return id; // hâlâ işleniyorsa TikTok tamamlar
}

// Video gönderisi (tek dosya, 1080x1920 mp4)
async function postVideo(file, caption, base = PUBLIC_URL) {
  const c = saved();
  if (!c) throw new Error('TikTok hesabı bağlı değil');
  if (!base) throw new Error('PUBLIC_URL tanımlı değil');
  const info = await creatorInfo();
  let privacy = c.privacy || 'SELF_ONLY';
  if (info.privacyOptions.length && !info.privacyOptions.includes(privacy)) privacy = info.privacyOptions.includes('SELF_ONLY') ? 'SELF_ONLY' : info.privacyOptions[0];
  const d = await initPost('/v2/post/publish/video/init/', {
    post_info: {
      title: caption.slice(0, 2200), privacy_level: privacy,
      disable_comment: !!c.disableComment || info.commentDisabled, disable_duet: true, disable_stitch: true,
      video_cover_timestamp_ms: 3000, brand_content_toggle: false, brand_organic_toggle: false,
    },
    source_info: { source: 'PULL_FROM_URL', video_url: `${base}/cikti/${encodeURIComponent(file)}` },
  });
  const id = d.publish_id;
  for (let i = 0; i < 36; i++) {
    await sleep(5000);
    const s = await api('/v2/post/publish/status/fetch/', { publish_id: id }).catch(() => null);
    if (!s) continue;
    if (s.status === 'PUBLISH_COMPLETE') return id;
    if (s.status === 'FAILED') throw new Error('TikTok paylaşımı başarısız: ' + (s.fail_reason || 'bilinmiyor'));
  }
  return id;
}

// Herkese açık durum (client key zaten OAuth adresinde görünür; secret gösterilmez)
const status = () => ({ clientKey: KEY(), clientKeyLength: KEY().length, sandbox: KEY().startsWith('sb'), secretSet: !!SECRET(), secretLength: SECRET().length });

module.exports = { status, postVideo, appReady, saved, update, clearConnection, loginUrl, connectFromCode, creatorInfo, postPhotos };
