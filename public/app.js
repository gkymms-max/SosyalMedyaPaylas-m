/* LinaPost paneli */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const enc = encodeURIComponent;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- İkonlar ----------
const P = {
  copy: 'M8 8V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-3v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2zm2 0h4a2 2 0 0 1 2 2v4h3V5h-9z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  calendar: 'M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2zM5 9h14v11H5z',
  pin: 'M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z',
  settings: 'M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3h-4l-.4 2.9a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1L11 21h4l.4-2.9c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
  logout: 'M10 17l1.4-1.4-2.6-2.6H20v-2H8.8l2.6-2.6L10 7l-5 5zM4 21h8v-2H4V5h8V3H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2z',
  menu: 'M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z',
  archive: 'M3 4h18v4H3zM5 9h14v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zm5 3v2h4v-2z',
  search: 'M10 3a7 7 0 1 0 4.2 12.6l5.1 5.1 1.4-1.4-5.1-5.1A7 7 0 0 0 10 3zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10z',
  plus: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z',
  list: 'M4 6h2v2H4zm4 0h12v2H8zM4 11h2v2H4zm4 0h12v2H8zm-4 5h2v2H4zm4 0h12v2H8z',
  left: 'M15.4 7.4L14 6l-6 6 6 6 1.4-1.4L10.8 12z', right: 'M8.6 16.6L10 18l6-6-6-6-1.4 1.4 4.6 4.6z',
  x: 'M18.3 5.7L16.9 4.3 12 9.2 7.1 4.3 5.7 5.7 10.6 12l-4.9 4.9 1.4 1.4 4.9-4.9 4.9 4.9 1.4-1.4-4.9-4.9z',
  image: 'M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.5 13.5l2.5 3 3.5-4.5 4.5 6H5z',
  whatsapp: 'M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm-3.2 5.5c.2 0 .4 0 .6.5l.8 1.9c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.4.8 1 1.5 1.7 2.1.7.6 1.4 1 2.2 1.3.2.1.4 0 .5-.1l.7-.9c.2-.2.4-.2.6-.1l1.9.9c.2.1.4.2.4.4.1.3 0 1.2-.5 1.7s-1.3.9-2.1.8c-1.6-.2-3.3-1-4.7-2.3-1.4-1.3-2.4-3-2.6-4.4-.1-.8.2-1.6.7-2.1.2-.3.6-.4.9-.4z', download: 'M11 3h2v9.2l3.3-3.3 1.4 1.4L12 16l-5.7-5.7 1.4-1.4 3.3 3.3zM4 18h16v2H4z', share: 'M18 16a3 3 0 0 0-2.4 1.2l-6.7-3.4a3 3 0 0 0 0-1.6l6.7-3.4A3 3 0 1 0 15 7l-6.7 3.4a3 3 0 1 0 0 3.2L15 17a3 3 0 1 0 3-1z',
  edit: 'M4 17.3V20h2.7l8-8-2.7-2.7zM19.7 7.3a1 1 0 0 0 0-1.4L18.1 4.3a1 1 0 0 0-1.4 0l-1.3 1.3 2.7 2.7z',
  send: 'M2 21l21-9L2 3v7l15 2-15 2z', eye: 'M12 5c-7 0-10 7-10 7s3 7 10 7 10-7 10-7-3-7-10-7zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8z',
  refresh: 'M17.7 6.3A8 8 0 1 0 19.9 14h-2.1a6 6 0 1 1-1.5-6.2L13 11h7V4z',
  trash: 'M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zM19 4h-3.5l-1-1h-5l-1 1H5v2h14z',
  check: 'M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z', alert: 'M1 21h22L12 2zm12-3h-2v-2h2zm0-4h-2v-4h2z',
  upload: 'M5 20h14v-2H5zM12 3l-5 5h3v6h4V8h3z', bolt: 'M7 2v11h3v9l7-12h-4l4-8z',
  layers: 'M12 2L2 7l10 5 10-5zm-10 10l10 5 10-5-2-1-8 4-8-4zm0 5l10 5 10-5-2-1-8 4-8-4z',
  facebook: 'M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.3v7A10 10 0 0 0 22 12z',
  tiktok: 'M16.6 2c.4 2.4 1.9 4 4.4 4.2v3.4a8 8 0 0 1-4.3-1.3v6.4A6.3 6.3 0 1 1 10.4 8.5v3.5a2.9 2.9 0 1 0 2.4 2.8V2z',
  instagram: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3zm5 3.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm5.5-4a1 1 0 1 1 0 2 1 1 0 0 1 0-2z',
};
const icon = (n, cls = '') => `<i data-icon="${n}" class="${cls}"><svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd">${P[n] ? `<path d="${P[n]}"/>` : ''}</svg></i>`;
function paintIcons(root = document) { $$('i[data-icon]:empty', root).forEach((el) => { el.outerHTML = icon(el.dataset.icon, el.className); }); }
const EMPTY_SVG = `<svg viewBox="0 0 120 90" fill="none"><rect x="18" y="14" width="84" height="62" rx="10" fill="#FCF1F5" stroke="#F0C9D6"/><rect x="28" y="26" width="30" height="38" rx="5" fill="#F8DDE6"/><rect x="64" y="28" width="28" height="5" rx="2.5" fill="#F0C9D6"/><rect x="64" y="39" width="22" height="5" rx="2.5" fill="#F4D8E2"/><circle cx="96" cy="68" r="13" fill="#9C234A"/><path d="M90 68h12M96 62v12" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const emptyState = (title, text, btn = '') => `<div class="empty">${EMPTY_SVG}<b>${title}</b>${text}${btn}</div>`;

// ---------- Yardımcılar ----------
let CITIES = [], ARCHIVE = [], POSTS = [], SETTINGS = null;
const state = { filter: '', view: 'liste', calMonth: new Date(), q: '' };

function toast(msg, err) {
  const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : '');
  t.innerHTML = icon(err ? 'alert' : 'check') + `<span>${esc(msg)}</span>`;
  $('#toasts').append(t); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, err ? 6000 : 3200);
}
async function api(url, opts = {}) {
  if (opts.json) { opts.body = JSON.stringify(opts.json); opts.headers = { 'Content-Type': 'application/json' }; }
  const r = await fetch(url, opts);
  if (r.status === 401) { location.href = '/giris'; throw new Error('Giriş gerekli'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'İşlem başarısız');
  return j;
}
async function busy(btn, fn) {
  if (btn) { btn.disabled = true; btn.classList.add('loading'); }
  try { return await fn(); } catch (e) { toast(e.message, true); } finally { if (btn) { btn.disabled = false; btn.classList.remove('loading'); } }
}
function confirmBox(title, text, okLabel = 'Onayla') {
  const d = $('#confirmModal'); $('h3', d).textContent = title; $('p', d).textContent = text; $('[value=yes]', d).textContent = okLabel;
  return new Promise((res) => {
    const h = (e) => { const b = e.target.closest('button'); if (!b) return; d.removeEventListener('click', h); d.close(); res(b.value === 'yes'); };
    d.addEventListener('click', h); d.showModal();
  });
}
// Görsel penceresi: birden çok sayfa varsa (kaydırmalı gönderi) oklarla gezilir
const VIEW = { list: [], i: 0 };
function drawView() {
  const d = $('#imgModal'); $('img', d).src = VIEW.list[VIEW.i];
  const many = VIEW.list.length > 1;
  d.classList.toggle('many', many);
  const label = VIEW.list[0].startsWith('/cikti/') ? (VIEW.i === 0 ? ' · Ana tasarım' : ' · Sevkiyat') : '';
  $('.im-count', d).textContent = many ? `${VIEW.i + 1} / ${VIEW.list.length}${label}` : '';
}
function showImage(src, i = 0) {
  VIEW.list = Array.isArray(src) ? src : String(src).split('|'); VIEW.i = i;
  drawView(); const d = $('#imgModal'); if (!d.open) d.showModal();
}
function stepView(n) { if (VIEW.list.length < 2) return; VIEW.i = (VIEW.i + n + VIEW.list.length) % VIEW.list.length; drawView(); }
$('#imgModal').addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (b) { e.stopPropagation(); stepView(Number(b.dataset.step)); } });
document.addEventListener('keydown', (e) => { if (!$('#imgModal').open) return; if (e.key === 'ArrowRight') stepView(1); if (e.key === 'ArrowLeft') stepView(-1); });
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-close-dialog]')) e.target.closest('dialog').close();
  if (e.target.tagName === 'DIALOG') e.target.close();
  const z = e.target.closest('[data-full]'); if (z) showImage(z.dataset.full, Number(z.dataset.i || 0));
});

const TR_MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const TR_DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const dayKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const fmtDate = (iso) => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
const fmtTime = (iso) => new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
function relTime(iso) {
  const diff = new Date(iso) - Date.now(); const h = Math.round(diff / 3600000);
  if (Math.abs(h) < 1) return diff > 0 ? 'birazdan' : 'az önce';
  if (Math.abs(h) < 24) return diff > 0 ? `${h} saat sonra` : `${-h} saat önce`;
  const d = Math.round(h / 24); return diff > 0 ? `${d} gün sonra` : `${-d} gün önce`;
}
const STATUS = { planlandi: 'Planlı', paylasiliyor: 'Paylaşılıyor', paylasildi: 'Paylaşıldı', hata: 'Hata' };
const badge = (s) => `<span class="badge b-${s}">${STATUS[s] || s}</span>`;
const plats = (p) => `<span class="chip-plat">${p.includes('facebook') ? icon('facebook', 'fb') : ''}${p.includes('instagram') ? icon('instagram', 'ig') : ''}${p.includes('tiktok') ? icon('tiktok', 'tt') : ''}</span>`;
const filesOf = (p) => [p.image_file, ...(p.extra_files ? p.extra_files.split(',') : [])].filter(Boolean);
const fullOf = (p) => filesOf(p).map((f) => '/cikti/' + enc(f)).join('|');
const thumbOf = (p, w = 240) => (p.image_file ? `/kucuk/${enc(p.image_file)}?w=${w}` : '');
const cityImg = (c, sub, f, w) => `/dosya/${enc(c)}/${sub}/${enc(f)}?w=${w}`;
function cityStatus(c) {
  if (!c.active) return ['bad', 'Manzara yok'];
  if (c.sevkiyat.length < 2) return ['warn', c.sevkiyat.length ? '1 sevkiyat fotoğrafı' : 'Sevkiyat fotoğrafı yok'];
  return ['ready', 'Hazır'];
}

// ---------- Sayfalar ----------
const PAGES = {
  genel: ['Genel bakış', () => `${new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })} · Hoş geldiniz`],
  gonderiler: ['Gönderiler', () => 'Planlanan ve paylaşılan tüm gönderiler'],
  sehirler: ['Şehirler', () => `${CITIES.length} şehir klasörü`],
  ayarlar: ['Ayarlar', () => 'Logo, açıklama şablonu ve hesap bağlantıları'],
};
let current = 'genel';
async function loadData() {
  let all; [all, POSTS, SETTINGS] = await Promise.all([api('/api/sehirler'), api('/api/gonderiler'), api('/api/ayarlar')]);
  CITIES = all.filter((c) => !c.archived); ARCHIVE = all.filter((c) => c.archived).sort((a, b) => b.archived.localeCompare(a.archived));
  const planned = POSTS.filter((p) => p.status === 'planlandi').length;
  $('#cntPlan').textContent = planned || ''; $('#cntCity').textContent = CITIES.length || '';
  renderSideConn();
}
function go(page, opts = {}) {
  if (!PAGES[page]) page = 'genel';
  current = page; document.body.classList.remove('menu-open');
  $$('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.tab === page));
  $$('.page').forEach((s) => s.classList.toggle('active', s.id === page));
  if (opts.view) setView(opts.view);
  history.replaceState(null, '', '#' + page);
  render();
}
function render() {
  $('#pageTitle').textContent = PAGES[current][0]; $('#pageSub').textContent = PAGES[current][1]();
  ({ genel: renderOverview, gonderiler: renderPosts, sehirler: renderCities, ayarlar: renderSettings })[current]();
  paintIcons();
setTimeout(metaReturn, 400);
}
async function refresh() { await loadData(); render(); }
$('#nav').addEventListener('click', (e) => { const a = e.target.closest('a[data-tab]'); if (a) go(a.dataset.tab); });
document.addEventListener('click', (e) => { const g = e.target.closest('[data-goto]'); if (g) go(g.dataset.goto, { view: g.dataset.view }); });
$('#menuBtn').onclick = () => document.body.classList.toggle('menu-open');
addEventListener('scroll', () => $('.topbar').classList.toggle('scrolled', scrollY > 4), { passive: true });
$('#search').addEventListener('input', (e) => {
  state.q = e.target.value.trim().toLocaleLowerCase('tr-TR');
  if (state.q && current === 'genel') go('gonderiler'); else render();
});
const matchQ = (s) => !state.q || String(s).toLocaleLowerCase('tr-TR').includes(state.q);

// ---------- Yan menü bağlantı kartı ----------
function renderSideConn() {
  const m = SETTINGS.meta; const fb = m.page && m.token; const ig = m.ig && m.token;
  $('#sideConn').innerHTML = `<b>Hesap bağlantıları</b><p>${fb && ig ? 'Paylaşıma hazır' : 'Otomatik paylaşım için bağlayın'}</p>
    <div class="dots"><span class="${fb ? 'on' : ''}">Facebook Sayfası</span><span class="${ig ? 'on' : ''}">Instagram</span></div>
    ${fb && ig ? '' : '<a href="#ayarlar" data-goto="ayarlar">Bağla</a>'}`;
}

// ---------- Genel bakış ----------
function renderOverview() {
  const count = (s) => POSTS.filter((p) => p.status === s).length;
  const now = new Date(); const monthShared = POSTS.filter((p) => p.status === 'paylasildi' && new Date(p.scheduled_at).getMonth() === now.getMonth()).length;
  const next = POSTS.filter((p) => p.status === 'planlandi').sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
  const ready = CITIES.filter((c) => cityStatus(c)[0] === 'ready').length;
  $('#stats').innerHTML = [
    ['hero', 'calendar', 'Planlı gönderi', count('planlandi'), next[0] ? `Sıradaki: ${relTime(next[0].scheduled_at)}` : 'Henüz plan yok'],
    ['', 'send', 'Bu ay paylaşılan', monthShared, `Toplam ${count('paylasildi')} paylaşım`],
    ['', 'pin', 'Şehir klasörü', CITIES.length, `${ready} tanesi paylaşıma hazır`],
    ['', 'alert', 'Hatalı gönderi', count('hata'), count('hata') ? 'İncelemeniz gerekiyor' : 'Her şey yolunda'],
  ].map(([cls, ic, l, v, sub], i) => `<div class="stat ${cls}"><div class="ic ${['brand', 'green', 'blue', 'red'][i]}">${icon(ic)}</div><div><small>${l}</small><b>${v}</b><em>${sub}</em></div></div>`).join('');

  // Haftalık şerit
  const days = []; const start = new Date(); start.setHours(0, 0, 0, 0);
  for (let i = 0; i < 7; i++) { const d = new Date(start); d.setDate(start.getDate() + i); days.push(d); }
  const byDay = {}; POSTS.forEach((p) => { const k = dayKey(new Date(p.scheduled_at)); (byDay[k] = byDay[k] || []).push(p); });
  $('#week').innerHTML = days.map((d, i) => {
    const list = byDay[dayKey(d)] || [];
    return `<div class="day ${i === 0 ? 'today' : ''}"><div class="day-h"><small>${i === 0 ? 'Bugün' : TR_DAYS[(d.getDay() + 6) % 7]}</small><b>${d.getDate()}</b></div>
      <div class="day-posts">${list.map((p) => `<img src="${thumbOf(p, 240)}" data-full="${fullOf(p)}" title="${esc(p.city)} · ${fmtTime(p.scheduled_at)}">`).join('')}</div>
      ${list.length ? '' : `<div class="day-empty" data-new-post data-date="${d.toISOString()}">+ Planla</div>`}</div>`;
  }).join('');

  $('#upcoming').innerHTML = next.slice(0, 5).map((p) => `<div class="upc"><img src="${thumbOf(p)}" data-full="${fullOf(p)}">
      <div><b>${esc(p.city)}</b><small>${fmtDate(p.scheduled_at)} · ${fmtTime(p.scheduled_at)}</small></div>${plats(p.platforms)}<span class="badge b-planlandi">${relTime(p.scheduled_at)}</span></div>`).join('')
    || emptyState('Planlanmış gönderi yok', 'İlk paylaşımınızı birkaç tıklamayla planlayın.', `<br><button class="btn primary sm" data-new-post>${icon('plus')}Yeni gönderi</button>`);

  // Kurulum listesi
  const s = SETTINGS; const anyKey = s.sources.unsplash || s.sources.pexels || s.sources.pixabay;
  const steps = [
    [CITIES.length > 0, 'İlk şehir klasörünü ekleyin', 'sehirler'],
    [ready > 0, 'Bir şehre 2 sevkiyat fotoğrafı yükleyin', 'sehirler'],
    [s.hasLogo, 'Gönderi logosunu yükleyin', 'ayarlar'],
    [anyKey, 'Kaliteli görsel kaynağı bağlayın (Pexels / Unsplash)', 'ayarlar'],
    [s.meta.page && s.meta.token, 'Facebook Sayfasını bağlayın', 'ayarlar'],
    [s.meta.ig && s.meta.token, 'Instagram hesabını bağlayın', 'ayarlar'],
  ];
  const done = steps.filter((x) => x[0]).length;
  $('#setupText').textContent = `${steps.length} adımdan ${done} tanesi tamamlandı`;
  $('#setupBar').style.width = (done / steps.length) * 100 + '%';
  $('#setup').innerHTML = steps.map(([ok, label, to]) => `<li class="${ok ? 'done' : ''}"><span class="tick">${ok ? icon('check') : ''}</span><span>${label}</span>${ok ? '' : `<button class="btn soft sm" data-goto="${to}">Git</button>`}</li>`).join('');
}

// ---------- Gönderiler ----------
function setView(v) { state.view = v; $$('#viewSeg button').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); $('#postsList').hidden = v !== 'liste'; $('#postsCal').hidden = v !== 'takvim'; }
$('#viewSeg').onclick = (e) => { const b = e.target.closest('button'); if (b) { setView(b.dataset.v); renderPosts(); paintIcons(); } };
$('#filter').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; state.filter = b.dataset.f; $$('#filter button').forEach((x) => x.classList.toggle('on', x === b)); renderPosts(); paintIcons(); };
function renderPosts() {
  const list = POSTS.filter((p) => (!state.filter || p.status === state.filter) && (matchQ(p.city) || matchQ(p.caption)));
  if (state.view === 'liste') {
    $('#postsList').innerHTML = list.length ? `<div class="prow head"><span></span><span>Şehir</span><span>Tarih</span><span class="plat-col">Platform</span><span class="st-col">Durum</span><span></span></div>` + list.map((p) => `
      <div class="prow" data-id="${p.id}">
        ${p.image_file ? `<div class="pthumb"><img src="${thumbOf(p)}" data-full="${fullOf(p)}" loading="lazy">${filesOf(p).length > 1 ? `<span class="pcount" title="Kaydırmalı gönderi: ${filesOf(p).length} görsel">${icon('copy')}${filesOf(p).length}</span>` : ''}</div>` : '<span></span>'}
        <div class="pcity"><b>${esc(p.city)}</b><small>${esc(p.caption.split('\n')[0])}</small></div>
        <div class="when"><b>${fmtDate(p.scheduled_at)}</b><small>${fmtTime(p.scheduled_at)} · ${relTime(p.scheduled_at)}</small></div>
        <div class="plat-col">${plats(p.platforms)}</div>
        <div class="st-col">${badge(p.status)}</div>
        <div class="row-acts">
          ${['planlandi', 'hata'].includes(p.status) ? `<button class="icon-btn" data-act="edit" title="Düzenle">${icon('edit')}</button>` : ''}
          ${p.status !== 'paylasildi' ? `<button class="icon-btn" data-act="now" title="Şimdi paylaş">${icon('send')}</button><button class="icon-btn" data-act="redo" title="Tasarımı yenile">${icon('refresh')}</button>` : ''}
          ${p.image_file ? `<button class="icon-btn wa-btn ${p.status === 'paylasildi' ? 'hot' : ''}" data-act="wa" title="WhatsApp kanalı için görseller ve açıklama">${icon('whatsapp')}</button>` : ''}
          <button class="icon-btn" data-act="del" title="Sil">${icon('trash')}</button>
        </div>
        ${p.error ? `<div class="err">${esc(p.error)}</div>` : ''}
      </div>`).join('')
      : emptyState(state.filter || state.q ? 'Sonuç yok' : 'Henüz gönderi yok', state.filter || state.q ? 'Filtreyi veya aramayı değiştirmeyi deneyin.' : 'Bir şehir seçip tarih belirleyin; tasarım otomatik hazırlanır.', state.filter || state.q ? '' : `<br><button class="btn primary sm" data-new-post>${icon('plus')}Yeni gönderi</button>`);
  } else renderCalendar(list);
}
function renderCalendar(list) {
  const m = state.calMonth; const first = new Date(m.getFullYear(), m.getMonth(), 1);
  const startOff = (first.getDay() + 6) % 7; const start = new Date(first); start.setDate(1 - startOff);
  const byDay = {}; list.forEach((p) => { const k = dayKey(new Date(p.scheduled_at)); (byDay[k] = byDay[k] || []).push(p); });
  $('#calTitle').textContent = `${TR_MONTHS[m.getMonth()]} ${m.getFullYear()}`;
  const today = dayKey(new Date()); let html = TR_DAYS.map((d) => `<div class="dn">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i); const k = dayKey(d);
    html += `<div class="cell ${d.getMonth() !== m.getMonth() ? 'out' : ''} ${k === today ? 'today' : ''}" data-new-post data-date="${d.toISOString()}"><span class="n">${d.getDate()}</span>
      ${(byDay[k] || []).map((p) => `<div class="ev ${p.status}" data-full="${fullOf(p)}"><img src="${thumbOf(p)}"><span>${fmtTime(p.scheduled_at)} ${esc(p.city)}</span></div>`).join('')}</div>`;
  }
  $('#cal').innerHTML = html;
}
$('#calPrev').onclick = () => { state.calMonth = new Date(state.calMonth.getFullYear(), state.calMonth.getMonth() - 1, 1); renderPosts(); };
$('#calNext').onclick = () => { state.calMonth = new Date(state.calMonth.getFullYear(), state.calMonth.getMonth() + 1, 1); renderPosts(); };
$('#calToday').onclick = () => { state.calMonth = new Date(); renderPosts(); };
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return; const id = b.closest('[data-id]').dataset.id;
  if (b.dataset.act === 'now' && await confirmBox('Şimdi paylaşılsın mı?', 'Gönderi seçili hesaplarda hemen yayınlanacak.', 'Paylaş'))
    busy(b, async () => { const r = await api(`/api/gonderiler/${id}/simdi`, { method: 'POST' }); r.ok ? toast('Gönderi paylaşıldı') : toast(r.errors.join(' | '), true); await refresh(); });
  if (b.dataset.act === 'wa') return openWhatsApp(id);
  if (b.dataset.act === 'edit') { const p = POSTS.find((x) => String(x.id) === String(id)); if (p) openDrawer({ edit: p }); return; }
  if (b.dataset.act === 'redo') busy(b, async () => { await api(`/api/gonderiler/${id}/yenile`, { method: 'POST' }); toast('Tasarım güncel görsellerle yenilendi'); await refresh(); });
  if (b.dataset.act === 'del' && await confirmBox('Gönderi silinsin mi?', "Bu işlem gönderiyi panelden kaldırır; Facebook/Instagram'da yayınlanmış olanı silmez.", 'Sil'))
    busy(b, async () => { await api(`/api/gonderiler/${id}`, { method: 'DELETE' }); toast('Gönderi silindi'); await refresh(); });
});

// ---------- Yeni gönderi paneli ----------
const form = $('#postForm');
let EDIT = null; // düzenlenen planlı gönderi
function showPv(files) {
  const full = files.map((f) => '/cikti/' + enc(f)).join('|');
  $('#pv').innerHTML = `<img src="/kucuk/${enc(files[0])}?w=960" data-full="${full}">${files.length > 1 ? `<span class="pv-badge">${icon('copy')}1 / ${files.length}</span>` : ''}`;
  $('#pvStrip').innerHTML = files.length > 1 ? `<p>Kaydırmalı gönderi · ${files.length} görsel</p><div>${files.map((f, i) => `<img src="/kucuk/${enc(f)}?w=240" data-full="${full}" data-i="${i}" title="${i ? 'Sevkiyat ' + i : 'Ana tasarım'}">`).join('')}</div>` : '';
  paintIcons($('#pv'));
}
function openDrawer({ city = '', date, edit } = {}) {
  EDIT = edit || null;
  $('#drawer h2').textContent = EDIT ? 'Gönderiyi düzenle' : 'Yeni gönderi';
  $('#drawer header p').textContent = EDIT ? 'Tarih, açıklama, platform veya şehri değiştirebilirsiniz' : 'Tasarım otomatik hazırlanır';
  $('#postSubmit').innerHTML = EDIT ? `${icon('check')}Kaydet` : `${icon('send')}Planla`;
  $('#pvRedo').hidden = !EDIT;
  if (EDIT) { city = ''; date = EDIT.scheduled_at; }
  const extra = EDIT && !CITIES.some((c) => c.name === EDIT.city) ? `<option value="${esc(EDIT.city)}">${esc(EDIT.city)}</option>` : '';
  form.city.innerHTML = '<option value="">Şehir seçin…</option>' + extra + CITIES.map((c) => `<option ${cityStatus(c)[0] !== 'ready' ? 'disabled' : ''} value="${esc(c.name)}">${esc(c.name)}${cityStatus(c)[0] !== 'ready' ? ' — ' + cityStatus(c)[1] : ''}</option>`).join('');
  const d = date ? new Date(date) : new Date(Date.now() + 86400000);
  if (d < new Date() && !EDIT) d.setTime(Date.now() + 3600000);
  if (EDIT) form.time.value = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  form.date.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  form.caption.value = ''; updateCount(); form.tiktok.checked = !!(TT && TT.connected); $('#ttNote').hidden = !(TT && TT.connected); $('#ttPv').hidden = !(TT && TT.connected);
  $('#pv').innerHTML = `<div class="pv-empty">${icon('image')}Şehir seçince tasarım burada görünür</div>`; $('#pvStrip').innerHTML = '';
  const quick = [['Yarın 10:00', 1, '10:00'], ['Yarın 19:00', 1, '19:00'], ['3 gün sonra', 3, '10:00'], ['Haftaya', 7, '10:00']];
  $('#quickDates').innerHTML = quick.map(([l, n, t]) => `<button type="button" data-q="${n}|${t}">${l}</button>`).join('');
  document.body.classList.add('drawer-open'); $('#drawer').setAttribute('aria-hidden', 'false');
  if (EDIT) {
    form.city.value = EDIT.city; form.caption.value = EDIT.caption; updateCount();
    const pl = EDIT.platforms.split(','); form.facebook.checked = pl.includes('facebook'); form.instagram.checked = pl.includes('instagram'); form.tiktok.checked = pl.includes('tiktok'); $('#ttNote').hidden = $('#ttPv').hidden = !form.tiktok.checked;
    showPv(filesOf(EDIT));
  } else if (city) { form.city.value = city; form.city.dispatchEvent(new Event('change')); } else setTimeout(() => form.city.focus(), 300);
}
$('#pvRedo').onclick = () => busy($('#pvRedo'), async () => {
  // Şehirdeki güncel fotoğraf seçimiyle tasarımı yeniden çiz
  const r = await api(`/api/gonderiler/${EDIT.id}/yenile`, { method: 'POST' });
  EDIT = { ...EDIT, image_file: r.files[0], extra_files: r.files.slice(1).join(',') }; showPv(r.files); toast('Tasarım güncel görsellerle yenilendi'); refresh();
});
function closeDrawer() { document.body.classList.remove('drawer-open'); $('#drawer').setAttribute('aria-hidden', 'true'); }
document.addEventListener('click', (e) => {
  const n = e.target.closest('[data-new-post]'); if (n && !e.target.closest('[data-full]')) { e.preventDefault(); openDrawer({ city: n.dataset.city, date: n.dataset.date }); }
  if (e.target.closest('[data-close]') || e.target.id === 'drawerBg') closeDrawer();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
$('#quickDates').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const [n, t] = b.dataset.q.split('|'); const d = new Date(Date.now() + n * 86400000);
  form.date.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; form.time.value = t; };
function updateCount() { const n = form.caption.value.length; const c = $('#capCount'); c.textContent = `${n} / 2200`; c.classList.toggle('warn', n > 2200); }
form.caption.addEventListener('input', updateCount);
form.city.addEventListener('change', async () => {
  const city = form.city.value; if (!city) return;
  $('#pv').innerHTML = '<div class="skel" style="width:100%;height:100%"></div>'; $('#pvStrip').innerHTML = '';
  const [cap, pv] = await Promise.allSettled([api('/api/aciklama/' + enc(city)), api('/api/onizleme/' + enc(city), { method: 'POST' })]);
  if (cap.status === 'fulfilled' && (!form.caption.value || EDIT)) { form.caption.value = cap.value.caption; updateCount(); }
  if (pv.status === 'fulfilled') showPv(pv.value.files || [pv.value.file]);
  else { $('#pv').innerHTML = `<div class="pv-empty">${icon('alert')}${esc(pv.reason.message)}</div>`; $('#pvStrip').innerHTML = ''; }
  paintIcons($('#pv'));
});
form.onsubmit = (e) => {
  e.preventDefault();
  const platforms = ['facebook', 'instagram', 'tiktok'].filter((p) => form[p].checked);
  if (!platforms.length) return toast('En az bir platform seçin', true);
  busy($('#postSubmit'), async () => {
    const body = { city: form.city.value, scheduled_at: new Date(`${form.date.value}T${form.time.value}`).toISOString(), caption: form.caption.value, platforms };
    if (EDIT) { await api(`/api/gonderiler/${EDIT.id}`, { method: 'PATCH', json: body }); closeDrawer(); toast('Gönderi güncellendi'); return refresh(); }
    await api('/api/gonderiler', { method: 'POST', json: body });
    closeDrawer(); toast('Gönderi planlandı'); await refresh();
  });
};

// ---------- Şehirler ----------
const CITY_MODE = {}; // şehir adı -> 'post' | 'kapak' (fotoğraflara tıklayınca neyin seçileceği)
let CITY_TAB = 'aktif';
function renderCities() {
  $('#cityTabs').innerHTML = `<button type="button" data-tab="aktif" class="${CITY_TAB === 'aktif' ? 'on' : ''}">Aktif <small>${CITIES.length}</small></button><button type="button" data-tab="arsiv" class="${CITY_TAB === 'arsiv' ? 'on' : ''}">${icon('archive')}Arşiv <small>${ARCHIVE.length}</small></button>`;
  if (CITY_TAB === 'arsiv') return renderArchive();
  const list = CITIES.filter((c) => matchQ(c.name));
  $('#cities').innerHTML = list.map((c) => {
    const [st, stText] = cityStatus(c);
    const kp = CITY_MODE[c.name] === 'kapak';
    return `<article class="city" data-city="${esc(c.name)}">
      <div class="cover">${c.active ? `<img data-z="manzara" data-zf="${esc(c.active)}" title="Büyüt" loading="lazy" src="${cityImg(c.name, 'manzara', c.active, 480)}" alt="">` : `<div class="noimg">${icon('image')}</div>`}
        <div class="tools"><button class="icon-btn" data-c="preview" title="Tasarımı önizle">${icon('eye')}</button><button class="icon-btn" data-c="gallery" title="Galeriden seç">${icon('grid')}</button><button class="icon-btn" data-c="newimg" title="Rastgele yeni manzara">${icon('refresh')}</button><button class="icon-btn" data-c="newship" title="Bu şehir için yeni sevkiyat aç">${icon('plus')}</button><button class="icon-btn" data-c="archive" title="Arşive taşı">${icon('archive')}</button><button class="icon-btn" data-c="delcity" title="Şehri sil">${icon('trash')}</button></div>
        ${c.credit ? `<div class="credit">${esc(c.credit)}</div>` : ''}</div>
      <div class="city-b">
        <div class="city-t"><h3>${esc(c.name)}</h3><span class="badge b-${st}">${stText}</span></div>
        <div><div class="lbl"><span>Sevkiyat fotoğrafları</span><span>${kp ? `Ana tasarım · ${c.kapak.length}/2` : `${c.sevkiyat.length} seçili · ${c.sevkiyat.length + 1} sayfa`}</span></div>
          <div class="seg ship-mode"><button type="button" data-mode="post" class="${kp ? '' : 'on'}">Gönderi sayfaları</button><button type="button" data-mode="kapak" class="${kp ? 'on' : ''}">Ana tasarımdaki 2 foto</button></div>
          <div class="thumbs ${kp ? 'kp' : ''}" style="margin-top:8px">${c.sevkiyatFiles.map((f) => { const list = kp ? c.kapak : c.sevkiyat; const on = list.includes(f); return `<div class="th ${on ? 'sel' : ''}" data-s="${esc(f)}" title="${kp ? (on ? 'Ana tasarımda ' + (list.indexOf(f) ? 'sağ' : 'sol') + ' çerçeve' : 'Ana tasarıma koy') : on ? `${list.indexOf(f) + 2}. sayfa · çıkarmak için tıkla` : 'Gönderiye ekle'}">${on ? `<span class="ord">${kp ? (list.indexOf(f) ? 'Sağ' : 'Sol') : list.indexOf(f) + 1}</span>` : ''}<img loading="lazy" src="${cityImg(c.name, 'sevkiyat', f, 240)}"><button class="x" data-ds="${esc(f)}" title="Sil">×</button><button class="z" data-z="sevkiyat" data-zf="${esc(f)}" title="Büyüt">${icon('search')}</button></div>`; }).join('')}
          <label class="add-th" title="Fotoğraf yükle">${icon('plus')}<input type="file" accept="image/*" multiple hidden data-upload></label></div></div>
        ${c.manzara.length > 1 ? `<details class="adv"><summary>Önceki manzaralar (${c.manzara.length})</summary><div class="inner thumbs">${c.manzara.map((f) => `<div class="th ${f === c.active ? 'sel' : ''}" data-m="${esc(f)}"><img loading="lazy" src="${cityImg(c.name, 'manzara', f, 240)}"><button class="x" data-dm="${esc(f)}" title="Sil">×</button><button class="z" data-z="manzara" data-zf="${esc(f)}" title="Büyüt">${icon('search')}</button></div>`).join('')}</div></details>` : ''}
        <details class="adv"><summary>Gelişmiş</summary><div class="inner">
          <label class="field">Ek (boş = otomatik)<input data-f="ek" value="${esc(c.ek)}" placeholder="ya, ye, a, e"></label>
          <label class="field">Görsel arama kelimesi<input data-f="query" value="${esc(c.query)}" placeholder="${esc(c.name)}"></label>
          <label class="field">İngilizce adı (İngilizce açıklama için)<input data-f="en" value="${esc(c.en || '')}" placeholder="${esc(c.enName || '')}"></label>
          <button class="btn ghost sm" data-c="save">Kaydet</button></div></details>
        <div class="city-f"><button class="btn ghost sm" data-c="gallery">${icon('image')}Manzara seç</button><button class="btn ghost sm" data-c="preview">${icon('eye')}Önizle</button><button class="btn primary sm" data-new-post data-city="${esc(c.name)}" ${st !== 'ready' ? 'disabled' : ''}>${icon('calendar')}Planla</button></div>
      </div></article>`;
  }).join('') || `<div class="card" style="grid-column:1/-1">${emptyState(state.q ? 'Sonuç yok' : 'Henüz şehir yok', state.q ? 'Aramayı değiştirmeyi deneyin.' : 'Bir şehir ekleyin; manzara görseli otomatik bulunur.', state.q ? '' : `<br><button class="btn primary sm" onclick="$('#addCityBtn').click()">${icon('plus')}Şehir ekle</button>`)}</div>`;
}
function renderArchive() {
  const list = ARCHIVE.filter((c) => matchQ(c.name));
  const fmt = (iso) => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  $('#cities').innerHTML = list.map((c) => `<article class="city archived" data-city="${esc(c.name)}">
      <div class="cover">${c.active ? `<img data-z="manzara" data-zf="${esc(c.active)}" loading="lazy" src="${cityImg(c.name, 'manzara', c.active, 480)}" alt="">` : `<div class="noimg">${icon('image')}</div>`}</div>
      <div class="city-b">
        <div class="city-t"><h3>${esc(c.name)}</h3><span class="badge b-ready">${c.archivedReason === 'elle' ? 'Arşivlendi' : 'Paylaşıldı'}</span></div>
        <p class="muted" style="font-size:12.5px;margin:0">${fmt(c.archived)} tarihinde arşivlendi · ${c.sevkiyatFiles.length} sevkiyat fotoğrafı</p>
        <div class="thumbs">${c.sevkiyatFiles.map((f) => `<div class="th"><img loading="lazy" src="${cityImg(c.name, 'sevkiyat', f, 240)}"><button class="z" data-z="sevkiyat" data-zf="${esc(f)}" title="Büyüt">${icon('search')}</button></div>`).join('')}</div>
        <div class="city-f"><button class="btn ghost sm" data-c="restore">${icon('refresh')}Geri al</button><button class="btn ghost sm danger" data-c="delcity">${icon('trash')}Sil</button></div>
      </div></article>`).join('') || `<div class="card" style="grid-column:1/-1">${emptyState('Arşiv boş', 'Paylaşımı tamamlanan şehirler buraya otomatik taşınır.')}</div>`;
}
$('#cityTabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) { CITY_TAB = b.dataset.tab; renderCities(); } });
$('#cities').addEventListener('click', async (e) => {
  const card = e.target.closest('.city'); if (!card) return; const name = card.dataset.city; const n = enc(name);
  const c = CITIES.find((x) => x.name === name) || ARCHIVE.find((x) => x.name === name);
  // Büyüteç: fotoğrafı seçmeden büyük açar, oklarla aynı klasördeki diğerlerine geçilir
  const zb = e.target.closest('[data-z]');
  if (zb) {
    e.stopPropagation(); const sub = zb.dataset.z; const files = sub === 'sevkiyat' ? c.sevkiyatFiles : c.manzara;
    return showImage(files.map((f) => `/dosya/${enc(c.name)}/${sub}/${enc(f)}`), Math.max(0, files.indexOf(zb.dataset.zf)));
  }
  const md = e.target.closest('[data-mode]'); if (md) { CITY_MODE[name] = md.dataset.mode; return renderCities(); }
  const t = e.target.closest('[data-c],[data-s],[data-m],[data-ds],[data-dm]'); if (!t) return;
  const act = t.dataset.c;
  if (act === 'preview') return busy(t, async () => { const r = await api(`/api/onizleme/${n}`, { method: 'POST' }); showImage((r.files || [r.file]).map((f) => '/cikti/' + enc(f))); });
  if (act === 'gallery') return openGallery(name);
  if (act === 'restore') { await api(`/api/sehirler/${encodeURIComponent(name)}/arsiv`, { method: 'POST', json: { geri: true } }); toast(`${name} arşivden çıkarıldı`); return refresh(); }
  if (act === 'archive') { await api(`/api/sehirler/${encodeURIComponent(name)}/arsiv`, { method: 'POST', json: {} }); toast(`${name} arşive taşındı`); return refresh(); }
  if (act === 'newimg') return busy(t, async () => { await api(`/api/sehirler/${n}/yeni-gorsel`, { method: 'POST' }); toast(`${name} için yeni manzara bulundu`); await refresh(); });
  if (act === 'save') return busy(t, async () => { await api(`/api/sehirler/${n}`, { method: 'PATCH', json: { ek: $('[data-f=ek]', card).value, query: $('[data-f=query]', card).value, en: $('[data-f=en]', card).value } }); toast('Kaydedildi'); await refresh(); });
  if (act === 'newship') return busy(t, async () => {
    const r = await api('/api/sehirler', { method: 'POST', json: { name } });
    toast(`${r.city.name} açıldı. Yeni sevkiyat fotoğraflarını oraya yükleyin.`); await refresh();
  });
  if (act === 'delcity') {
    if (!await confirmBox(`${name} silinsin mi?`, 'Şehir klasörü, manzara ve sevkiyat fotoğraflarıyla birlikte kalıcı olarak silinir. Daha önce planlanmış gönderiler etkilenmez.', 'Sil')) return;
    await api(`/api/sehirler/${n}`, { method: 'DELETE' }); toast(`${name} silindi`); return refresh();
  }
  if (t.dataset.ds || t.dataset.dm) {
    e.stopPropagation(); const [sub, f] = t.dataset.ds ? ['sevkiyat', t.dataset.ds] : ['manzara', t.dataset.dm];
    if (await confirmBox('Fotoğraf silinsin mi?', 'Bu fotoğraf klasörden kalıcı olarak silinir.', 'Sil')) { await api(`/api/sehirler/${n}/${sub}/${enc(f)}`, { method: 'DELETE' }); toast('Fotoğraf silindi'); await refresh(); }
    return;
  }
  if (t.dataset.m) { await api(`/api/sehirler/${n}`, { method: 'PATCH', json: { active: t.dataset.m } }); return refresh(); }
  if (t.dataset.s && CITY_MODE[name] === 'kapak') {
    const f = t.dataset.s; let k = c.kapak.filter((x) => x !== f);
    if (!c.kapak.includes(f)) k = [...k, f].slice(-2);
    await api(`/api/sehirler/${n}`, { method: 'PATCH', json: { kapak: k } }); return refresh();
  }
  if (t.dataset.s) {
    let sel = c.sevkiyat.filter((f) => f !== t.dataset.s); if (!c.sevkiyat.includes(t.dataset.s)) { if (sel.length >= 9) return toast('En fazla 9 sevkiyat fotoğrafı seçilebilir (Instagram sınırı 10 görsel)', true); sel = [...sel, t.dataset.s]; }
    if (!sel.length) return toast('En az 1 sevkiyat fotoğrafı seçili olmalı', true);
    await api(`/api/sehirler/${n}`, { method: 'PATCH', json: { sevkiyat: sel } }); return refresh();
  }
});
// ---------- Manzara galerisi ----------
const GAL = { city: null, list: [], src: 'Tümü' };
async function openGallery(city, again = false) {
  GAL.city = city; const d = $('#galModal');
  $('#galSub').textContent = `${city} için görseller aranıyor…`;
  $('#galGrid').innerHTML = Array.from({ length: 12 }, () => '<div class="gal-item sk"></div>').join('');
  $('#galSrc').innerHTML = '';
  if (!d.open) d.showModal();
  try {
    const r = await api(`/api/sehirler/${enc(city)}/adaylar${again ? '?yenile=1' : ''}`);
    GAL.list = r.list; GAL.src = 'Tümü';
    const srcs = ['Tümü', ...new Set(r.list.map((x) => x.source))];
    $('#galSrc').innerHTML = srcs.length > 2 ? srcs.map((s) => `<button type="button" data-src="${esc(s)}" class="${s === 'Tümü' ? 'on' : ''}">${esc(s)} <small>${s === 'Tümü' ? r.list.length : r.list.filter((x) => x.source === s).length}</small></button>`).join('') : '';
    $('#galSub').textContent = r.list.length ? `${r.list.length} görsel bulundu. Tasarımda kullanmak istediğinize tıklayın.` : 'Görsel bulunamadı. Şehir kartındaki "Gelişmiş" bölümünden arama kelimesini değiştirmeyi deneyin.';
    if (r.errors.length) $('#galSub').textContent += ' (Bazı kaynaklara ulaşılamadı)';
    drawGallery();
  } catch (err) { $('#galGrid').innerHTML = ''; $('#galSub').textContent = err.message; }
}
function drawGallery() {
  const l = GAL.list.filter((x) => GAL.src === 'Tümü' || x.source === GAL.src);
  $('#galGrid').innerHTML = l.map((x) => `<button type="button" class="gal-item${x.used ? ' used' : ''}" data-id="${esc(x.id)}" title="${esc(x.credit)}"><img loading="lazy" src="${esc(x.thumb)}" alt=""><span class="gal-meta"><b>${esc(x.source)}</b>${x.w ? `${x.w}×${x.h}` : ''}</span>${x.used ? '<span class="gal-used">Kullanıldı</span>' : ''}</button>`).join('');
}
$('#galSrc').addEventListener('click', (e) => { const b = e.target.closest('[data-src]'); if (!b) return; GAL.src = b.dataset.src; document.querySelectorAll('#galSrc button').forEach((x) => x.classList.toggle('on', x === b)); drawGallery(); });
$('#galReload').addEventListener('click', () => openGallery(GAL.city, true));
$('#galGrid').addEventListener('click', async (e) => {
  const b = e.target.closest('.gal-item[data-id]'); if (!b || b.classList.contains('loading')) return;
  b.classList.add('loading');
  try {
    await api(`/api/sehirler/${enc(GAL.city)}/sec`, { method: 'POST', json: { id: b.dataset.id } });
    $('#galModal').close(); toast(`${GAL.city} manzarası güncellendi`); await refresh();
  } catch (err) { b.classList.remove('loading'); toast(err.message, true); }
});

async function uploadTo(city, files) {
  const fd = new FormData(); for (const f of files) fd.append('files', f);
  toast(`${files.length} fotoğraf yükleniyor…`);
  try { await api(`/api/sehirler/${enc(city)}/sevkiyat`, { method: 'POST', body: fd }); toast('Fotoğraflar yüklendi'); await refresh(); } catch (err) { toast(err.message, true); }
}
$('#cities').addEventListener('change', (e) => { if (e.target.matches('[data-upload]')) uploadTo(e.target.closest('.city').dataset.city, e.target.files); });
['dragover', 'dragleave', 'drop'].forEach((ev) => $('#cities').addEventListener(ev, (e) => {
  const z = e.target.closest('.add-th'); if (!z) return; e.preventDefault();
  z.classList.toggle('over', ev === 'dragover'); if (ev === 'drop') uploadTo(z.closest('.city').dataset.city, e.dataTransfer.files);
}));
$('#addCityBtn').onclick = () => { $('#cityForm').reset(); $('#cityModal').showModal(); };
$('#cityForm').onsubmit = (e) => {
  e.preventDefault(); const name = e.target.name.value;
  busy($('#cityForm .primary'), async () => {
    const r = await api('/api/sehirler', { method: 'POST', json: { name } }); $('#cityModal').close();
    const nm = r.city.name;
    r.warning ? toast(`${nm} eklendi ama görsel bulunamadı: ${r.warning}`, true) : toast(nm !== name.trim() ? `${nm} açıldı (aynı şehir için yeni sevkiyat)` : `${nm} eklendi, manzara bulundu`);
    await refresh();
  });
};

// ---------- Ayarlar ----------
function renderSettings() {
  const s = SETTINGS;
  $('#logoPreview').innerHTML = s.hasLogo ? `<img src="/logo?t=${Date.now()}">` : '<span class="muted">Logo yok</span>';
  const m = s.meta;
  const acc = (cls, ic, name, desc, ok) => `<div class="acc"><div class="logo ${cls}">${icon(ic)}</div><div><b>${name}</b><small>${esc(desc)}</small></div><span class="badge ${ok ? 'b-ready' : 'b-warn'}">${ok ? 'Bağlı' : 'Bağlı değil'}</span></div>`;
  const connected = m.page && m.token;
  const cb = location.origin + '/meta/geri';
  $('#accounts').innerHTML = acc('fb', 'facebook', 'Facebook Sayfası', m.pageName || 'Gönderiler sayfanızda yayınlanır', connected)
    + acc('ig', 'instagram', 'Instagram İşletme', m.igUsername ? '@' + m.igUsername : (connected ? 'Sayfaya bağlı Instagram İşletme hesabı bulunamadı' : 'İşletme/İçerik Üreticisi hesabı gerekir'), m.ig && m.token)
    + `<div class="fb-connect">${m.appReady
      ? `<a class="btn fb-btn" href="/meta/baglan">${icon('facebook')}${connected ? 'Yeniden bağlan' : 'Facebook ile bağlan'}</a>${m.via === 'facebook' ? '<button type="button" class="btn ghost sm" id="metaOff">Bağlantıyı kaldır</button>' : ''}`
      : `<div class="note"><b>Bir kerelik kurulum gerekli</b><p>"Facebook ile bağlan" düğmesinin çalışması için Meta'da bir uygulama açılıp <code>META_APP_ID</code> ve <code>META_APP_SECRET</code> değerleri Railway'e eklenmeli.</p><p>Meta uygulamasında izin verilecek yönlendirme adresi:</p><div class="copy"><code>${esc(cb)}</code><button type="button" class="btn ghost sm" data-copy="${esc(cb)}">Kopyala</button></div></div>`}</div>`
    + '<div id="metaOut"></div>';
  if (document.activeElement !== $('#tpl')) $('#tpl').value = s.captionTemplate;
  $('#credit').checked = s.addCredit; tplPreview(); loadTikTok();
  const src = [['Pexels', s.sources.pexels, 'Profesyonel, modern fotoğraflar'], ['Unsplash', s.sources.unsplash, 'Yüksek çözünürlüklü manzaralar'], ['Pixabay', s.sources.pixabay, 'Geniş ücretsiz arşiv'], ['Wikimedia', true, 'Seçkin kaliteli görseller']];
  $('#sources').innerHTML = src.map(([n, ok, d]) => `<div class="src"><b>${n}</b><small>${d}</small><span class="badge ${ok ? 'b-ready' : 'b-warn'}">${ok ? 'Aktif' : 'Anahtar gerekli'}</span></div>`).join('');
}
function tplPreview() {
  const c0 = CITIES.find((x) => x.active) || { name: 'Kayseri' };
  const c = { ...c0, name: c0.name.replace(/\s*(\(\d+\)|#\d+|\d+)$/, '') || c0.name };
  const up = c.name.toLocaleUpperCase('tr-TR');
  const V = 'aıoueiöüAIOUEİÖÜ', B = 'aıouAIOU'; let lv = ''; for (const ch of [...c.name].reverse()) if (V.includes(ch)) { lv = ch; break; }
  const ek = c.ek || ((V.includes(c.name.slice(-1)) ? 'y' : '') + (B.includes(lv) ? 'a' : 'e'));
  $('#tplPreview').innerHTML = '<b>ozayplise</b> ' + esc($('#tpl').value.replaceAll('{SEHIR_EK}', up + '’' + ek.toLocaleUpperCase('tr-TR')).replaceAll('{Sehir}', c.name).replaceAll('{SEHIR}', up).replaceAll('{City}', c.enName || c.name).replaceAll('{CITY}', (c.enName || c.name).toUpperCase()).replaceAll('{sehir_etiket}', c.name.toLocaleLowerCase('tr-TR')));
}
$('#tpl').addEventListener('input', tplPreview);
$('.tokens').onclick = (e) => { const b = e.target.closest('[data-token]'); if (!b) return; const ta = $('#tpl'); const p = ta.selectionStart; ta.setRangeText(b.dataset.token, p, ta.selectionEnd, 'end'); ta.focus(); tplPreview(); };
$('#saveTpl').onclick = (e) => busy(e.currentTarget, async () => { SETTINGS = { ...SETTINGS, ...(await api('/api/ayarlar', { method: 'PUT', json: { captionTemplate: $('#tpl').value, addCredit: $('#credit').checked } })) }; toast('Şablon kaydedildi'); });
async function uploadLogo(file) {
  const fd = new FormData(); fd.append('file', file);
  try { await api('/api/logo', { method: 'POST', body: fd }); toast('Logo güncellendi'); await refresh(); } catch (err) { toast(err.message, true); }
}
$('#logoInput').onchange = (e) => e.target.files[0] && uploadLogo(e.target.files[0]);
['dragover', 'dragleave', 'drop'].forEach((ev) => $('#logoDrop').addEventListener(ev, (e) => { e.preventDefault(); $('#logoDrop').classList.toggle('over', ev === 'dragover'); if (ev === 'drop' && e.dataTransfer.files[0]) uploadLogo(e.dataTransfer.files[0]); }));
$('#accounts').addEventListener('click', async (e) => {
  const c = e.target.closest('[data-copy]');
  if (c) { navigator.clipboard.writeText(c.dataset.copy).then(() => toast('Kopyalandı')); return; }
  if (e.target.closest('#metaOff') && await confirmBox('Bağlantı kaldırılsın mı?', 'Planlanan gönderiler, yeniden bağlanana kadar paylaşılamaz.', 'Kaldır')) {
    await api('/api/meta', { method: 'DELETE' }); toast('Bağlantı kaldırıldı'); await refresh();
  }
});
// Facebook'tan dönüşte sonucu göster
async function metaReturn() {
  const q = new URLSearchParams(location.search); const r = q.get('meta'); if (!r) return;
  history.replaceState(null, '', '/' + location.hash);
  if (r === 'ok') toast('Hesap bağlandı');
  else if (r === 'iptal') toast('Bağlantı iptal edildi', true);
  else if (r === 'uygulama') toast('Önce Meta uygulama bilgileri eklenmeli', true);
  else if (r === 'hata') toast(q.get('m') || 'Bağlantı kurulamadı', true);
  else if (r === 'sec') {
    const pages = await api('/api/meta/sayfalar'); if (!pages.length) return toast('Süre doldu, tekrar bağlanın', true);
    const d = $('#pageModal');
    $('#pageList').innerHTML = pages.map((p) => `<button type="button" class="page-opt" data-page="${esc(p.pageId)}">${p.picture ? `<img src="${esc(p.picture)}" alt="">` : `<span class="ph">${icon('facebook')}</span>`}<span><b>${esc(p.pageName)}</b><small>${p.igUsername ? 'Instagram: @' + esc(p.igUsername) : 'Bağlı Instagram yok'}</small></span></button>`).join('');
    d.showModal();
  }
}
$('#pageList').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-page]'); if (!b) return;
  try { await api('/api/meta/sec', { method: 'POST', json: { pageId: b.dataset.page } }); $('#pageModal').close(); toast('Hesap bağlandı'); await refresh(); } catch (err) { toast(err.message, true); }
});
$('#metaTest').onclick = (e) => busy(e.currentTarget, async () => {
  const r = await api('/api/meta-kontrol');
  const line = (n, x) => `${n}: ${x.ok ? '✓ ' + x.name : '✗ ' + x.error}`;
  $('#metaOut').textContent = line('Facebook', r.facebook) + '\n' + line('Instagram', r.instagram);
});

// ---------- Başlat ----------
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (PAGES[h] && h !== current) go(h); });
paintIcons();
loadData().then(() => go(location.hash.slice(1))).catch((e) => toast(e.message, true));

// WhatsApp kanalı: görseller WhatsApp ölçüsünde; sürükle-bırak, indir veya telefondan paylaş + açıklamayı kopyala
const WAS = { id: null, format: 'kare', files: [], caption: '' };
async function openWhatsApp(id, format) {
  WAS.id = id; if (format) WAS.format = format;
  const d = $('#waModal'); $$('#waFmt button').forEach((x) => x.classList.toggle('on', x.dataset.fmt === WAS.format));
  $('#waGrid').className = 'wa-grid ' + WAS.format;
  $('#waGrid').innerHTML = '<div class="gal-item sk"></div><div class="gal-item sk"></div><div class="gal-item sk"></div>';
  if (!d.open) d.showModal();
  try {
    const r = await api(`/api/gonderiler/${id}/whatsapp`, { method: 'POST', json: { format: WAS.format } });
    WAS.files = r.files; WAS.caption = r.caption; $('#waCap').value = r.caption;
    $('#waGrid').innerHTML = r.files.map((f, i) => `<figure class="wa-item"><img src="/cikti/${enc(f)}" draggable="true" data-wa="${i}" title="Sürükleyip WhatsApp'a veya masaüstüne bırakın"><figcaption><span>${i + 1}. görsel</span><a class="icon-btn" href="/cikti/${enc(f)}" download="ozay-whatsapp-${i + 1}.jpg" title="İndir">${icon('download')}</a></figcaption></figure>`).join('');
    $('#waShare').hidden = !(navigator.canShare && navigator.share);
  } catch (err) { $('#waGrid').innerHTML = `<p class="muted">${esc(err.message)}</p>`; }
}
$('#waFmt').onclick = (e) => { const b = e.target.closest('[data-fmt]'); if (b && b.dataset.fmt !== WAS.format) openWhatsApp(WAS.id, b.dataset.fmt); };
$('#waGrid').addEventListener('dragstart', (e) => {
  const im = e.target.closest('[data-wa]'); if (!im) return; const i = Number(im.dataset.wa);
  // Chrome: masaüstüne bırakınca dosya olarak kaydedilir
  try { e.dataTransfer.setData('DownloadURL', `image/jpeg:ozay-whatsapp-${i + 1}.jpg:${new URL(im.src, location.href).href}`); } catch {}
});
$('#waCopy').onclick = async () => { try { await navigator.clipboard.writeText($('#waCap').value); } catch { $('#waCap').select(); document.execCommand('copy'); } toast('Açıklama kopyalandı'); };
$('#waAll').onclick = async () => { for (const a of $$('#waGrid a[download]')) { a.click(); await new Promise((r) => setTimeout(r, 400)); } };
$('#waShare').onclick = async () => {
  try {
    const files = await Promise.all(WAS.files.map(async (f, i) => new File([await (await fetch('/cikti/' + enc(f))).blob()], `ozay-whatsapp-${i + 1}.jpg`, { type: 'image/jpeg' })));
    try { await navigator.clipboard.writeText($('#waCap').value); } catch {}
    await navigator.share({ files, text: $('#waCap').value });
  } catch (err) { if (err.name !== 'AbortError') toast('Paylaşılamadı: ' + err.message, true); }
};

// ---------- TikTok ----------
let TT = null;
const TT_PRIV = { PUBLIC_TO_EVERYONE: 'Herkes', MUTUAL_FOLLOW_FRIENDS: 'Arkadaşlar', FOLLOWER_OF_CREATOR: 'Takipçiler', SELF_ONLY: 'Sadece ben' };
async function loadTikTok() {
  try { TT = await api('/api/tiktok'); } catch { return; }
  const t = TT; const box = $('#ttBox'); if (!box) return;
  const cb = t.redirectUri;
  let html = `<div class="acc"><div class="logo tt">${icon('tiktok')}</div><div><b>TikTok</b><small>${t.connected ? esc((t.creator && t.creator.nickname) || t.displayName || 'Bağlı hesap') : 'Özay Plise TikTok hesabını bağlayın'}</small></div><span class="badge ${t.connected ? 'b-ready' : 'b-warn'}">${t.connected ? 'Bağlı' : 'Bağlı değil'}</span></div>`;
  if (t.connected) {
    const opts = (t.creator && t.creator.privacyOptions.length ? t.creator.privacyOptions : ['SELF_ONLY']);
    html += `<div class="tt-opts">
      <label class="field">Kimler görsün<select id="ttPriv">${opts.map((o) => `<option value="${o}" ${o === t.privacy ? 'selected' : ''}>${TT_PRIV[o] || o}</option>`).join('')}</select></label>
      <label class="check"><input type="checkbox" id="ttComments" ${t.disableComment ? '' : 'checked'} ${t.creator && t.creator.commentDisabled ? 'disabled' : ''}> Yorumlara izin ver</label>
      <label class="check"><input type="checkbox" id="ttMusic" ${t.autoMusic ? 'checked' : ''}> Otomatik müzik ekle (fotoğraf gönderisinde)</label>
      ${opts.length === 1 && opts[0] === 'SELF_ONLY' ? '<p class="muted small">TikTok uygulamayı onaylayana kadar gönderiler yalnızca "Sadece ben" olarak paylaşılır.</p>' : ''}
      ${t.creatorError ? `<p class="muted small">${esc(t.creatorError)}</p>` : ''}
      <div class="fb-connect"><a class="btn tt-btn" href="/tiktok/baglan">${icon('tiktok')}Yeniden bağlan</a><button type="button" class="btn ghost sm" id="ttOff">Bağlantıyı kaldır</button></div></div>`;
  } else if (t.appReady) {
    html += `<div class="fb-connect"><a class="btn tt-btn" href="/tiktok/baglan">${icon('tiktok')}TikTok ile bağlan</a></div>`;
  } else {
    html += `<div class="note"><b>Bir kerelik kurulum gerekli</b><p>TikTok geliştirici uygulamasının <code>Client key</code> ve <code>Client secret</code> değerleri Railway'e <code>TIKTOK_CLIENT_KEY</code> ve <code>TIKTOK_CLIENT_SECRET</code> olarak eklenmeli.</p><p>TikTok uygulamasına yazılacak yönlendirme adresi:</p><div class="copy"><code>${esc(cb)}</code><button type="button" class="btn ghost sm" data-copy="${esc(cb)}">Kopyala</button></div></div>`;
  }
  const fmt = SETTINGS.tiktokFormat || 'video';
  html += `<div class="seg tt-fmt" id="ttFmt" style="margin-top:12px"><button type="button" data-fmt="video" class="${fmt === 'video' ? 'on' : ''}">Hareketli video</button><button type="button" data-fmt="foto" class="${fmt === 'foto' ? 'on' : ''}">Fotoğraf gönderisi</button></div>`;
  html += `<div class="tt-music"><div><b>Video müziği</b><small>${SETTINGS.hasMusic ? 'Müzik yüklü, videolara eklenir' : 'Yüklenmezse video sessiz olur'}</small></div><label class="btn ghost sm">${SETTINGS.hasMusic ? 'Değiştir' : 'Müzik yükle'}<input type="file" id="ttMusic" accept=".mp3,.m4a,.aac,.wav,audio/*" hidden></label>${SETTINGS.hasMusic ? '<button type="button" class="btn ghost sm" id="ttMusicOff">Kaldır</button>' : ''}</div><p class="muted small">Yalnızca kullanım hakkınız olan (telifsiz veya satın alınmış) bir müzik yükleyin.</p>`;
  html += `<details class="adv"><summary>Alan adı doğrulama ${t.verify ? '· <span class="ok">kaydedildi</span>' : ''}</summary><div class="inner">
    <p class="muted small">TikTok'un "URL prefix" doğrulamasında verdiği dosyanın adını ve içeriğini girin; dosya bu sitenin kökünde yayınlanır.</p>
    <label class="field">Dosya adı<input id="ttVName" placeholder="tiktokXXXX.txt" value="${esc(t.verify || '')}"></label>
    <label class="field">Dosya içeriği<input id="ttVContent" placeholder="tiktok-developers-site-verification=..."></label>
    <button type="button" class="btn ghost sm" id="ttVSave">Kaydet</button></div></details>`;
  box.innerHTML = html; paintIcons(box);
}
$('#ttBox').addEventListener('change', async (e) => {
  const body = {};
  if (e.target.id === 'ttPriv') body.privacy = e.target.value;
  if (e.target.id === 'ttComments') body.disableComment = !e.target.checked;
  if (e.target.id === 'ttMusic') body.autoMusic = e.target.checked;
  if (e.target.id === 'ttMusic' && e.target.files[0]) {
    const fd = new FormData(); fd.append('file', e.target.files[0]);
    try { await api('/api/muzik', { method: 'POST', body: fd }); toast('Müzik yüklendi'); SETTINGS.hasMusic = true; loadTikTok(); } catch (err) { toast(err.message, true); }
    return;
  }
  if (Object.keys(body).length) { await api('/api/tiktok', { method: 'PUT', json: body }); toast('TikTok ayarı kaydedildi'); TT = { ...TT, ...body }; }
});
$('#ttBox').addEventListener('click', async (e) => {
  const c = e.target.closest('[data-copy]'); if (c) { navigator.clipboard.writeText(c.dataset.copy).then(() => toast('Kopyalandı')); return; }
  if (e.target.closest('#ttOff') && await confirmBox('TikTok bağlantısı kaldırılsın mı?', 'TikTok seçili gönderiler yeniden bağlanana kadar paylaşılamaz.', 'Kaldır')) { await api('/api/tiktok', { method: 'DELETE' }); toast('Bağlantı kaldırıldı'); loadTikTok(); }
  if (e.target.closest('#ttMusicOff')) { await api('/api/muzik', { method: 'DELETE' }); SETTINGS.hasMusic = false; toast('Müzik kaldırıldı'); loadTikTok(); return; }
  const fb = e.target.closest('#ttFmt [data-fmt]');
  if (fb) { SETTINGS = { ...SETTINGS, ...(await api('/api/ayarlar', { method: 'PUT', json: { tiktokFormat: fb.dataset.fmt } })) }; toast('TikTok biçimi kaydedildi'); loadTikTok(); return; }
  if (e.target.closest('#ttVSave')) {
    try { const r = await api('/api/tiktok/dogrulama', { method: 'POST', json: { name: $('#ttVName').value, content: $('#ttVContent').value } }); toast('Doğrulama dosyası yayında: ' + r.url); loadTikTok(); } catch (err) { toast(err.message, true); }
  }
});
(function ttReturn() {
  const q = new URLSearchParams(location.search); const r = q.get('tiktok'); if (!r) return;
  history.replaceState(null, '', '/' + location.hash);
  setTimeout(() => {
    if (r === 'ok') toast('TikTok hesabı bağlandı');
    else if (r === 'iptal') toast('TikTok bağlantısı iptal edildi', true);
    else if (r === 'uygulama') toast('Önce TikTok uygulama bilgileri Railway\'e eklenmeli', true);
    else toast(q.get('m') || 'TikTok bağlanamadı', true);
  }, 500);
})();

// TikTok önizleme (çekmecede TikTok seçiliyken)
$('#ttPv').onclick = () => {
  const city = form.city.value; if (!city) return toast('Önce şehir seçin', true);
  busy($('#ttPv'), async () => {
    const r = await api('/api/tiktok/onizleme/' + enc(city), { method: 'POST' });
    if (r.video) { const d = $('#vidModal'); $('#vidModal video').src = '/cikti/' + enc(r.video); d.showModal(); $('#vidModal video').play().catch(() => {}); }
    else showImage(r.files.map((f) => '/cikti/' + enc(f)));
  });
};
$('#vidModal').addEventListener('close', () => { const v = $('#vidModal video'); v.pause(); v.removeAttribute('src'); v.load(); });
form.tiktok.addEventListener('change', () => { $('#ttNote').hidden = !form.tiktok.checked; $('#ttPv').hidden = !form.tiktok.checked; });
