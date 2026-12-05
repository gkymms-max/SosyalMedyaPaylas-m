const $ = (s, el = document) => el.querySelector(s);
const enc = encodeURIComponent;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let CITIES = [], POSTS = [], FILTER = '';

function toast(msg, err) { const t = $('#toast'); t.textContent = msg; t.className = 'show' + (err ? ' err' : ''); clearTimeout(t._h); t._h = setTimeout(() => (t.className = ''), err ? 6000 : 3000); }
async function api(url, opts = {}) {
  if (opts.json) { opts.body = JSON.stringify(opts.json); opts.headers = { 'Content-Type': 'application/json' }; }
  const r = await fetch(url, opts);
  if (r.status === 401) { location.href = '/giris'; throw new Error('Giriş gerekli'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || r.statusText); return j;
}
async function busy(btn, fn) {
  btn.disabled = true; btn.classList.add('loading');
  try { await fn(); } catch (e) { toast(e.message, true); } finally { btn.disabled = false; btn.classList.remove('loading'); }
}
function preview(src) { const d = $('#onizleme'); $('img', d).src = src; d.showModal(); }
$('#onizleme').addEventListener('click', (e) => { if (e.target.id === 'onizleme') e.target.close(); });
const fmt = (iso) => new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short', hour: '2-digit', minute: '2-digit' });
const STATUS = { planlandi: 'Planlı', paylasiliyor: 'Paylaşılıyor', paylasildi: 'Paylaşıldı', hata: 'Hata' };
const PLAT = (p) => p.split(',').map((x) => (x === 'facebook' ? 'Facebook' : 'Instagram')).join(' · ');
const img = (c, sub, f, w) => `/dosya/${enc(c)}/${sub}/${enc(f)}?w=${w}`;

// ---------- Sekmeler ----------
const LOADERS = { genel: loadOverview, sehirler: loadCities, gonderiler: loadPosts, ayarlar: loadSettings };
function go(tab) {
  document.querySelectorAll('.sidebar nav button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.id === tab));
  history.replaceState(null, '', '#' + tab); LOADERS[tab]().catch((e) => toast(e.message, true));
}
document.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => go(b.dataset.tab)));
document.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => go(b.dataset.go)));

// ---------- Genel bakış ----------
async function loadOverview() {
  [CITIES, POSTS] = await Promise.all([api('/api/sehirler'), api('/api/gonderiler')]);
  const c = (s) => POSTS.filter((p) => p.status === s).length;
  $('#stats').innerHTML = [
    ['Şehir klasörü', CITIES.length, ''], ['Planlı gönderi', c('planlandi'), 'dark'],
    ['Paylaşılan', c('paylasildi'), ''], ['Hatalı', c('hata'), ''],
  ].map(([l, v, cls]) => `<div class="stat ${cls}"><small>${l}</small><b>${v}</b></div>`).join('');
  const next = POSTS.filter((p) => p.status === 'planlandi').sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at)).slice(0, 5);
  $('#yaklasan').innerHTML = next.length ? next.map(postRow).join('') : '<div class="empty"><b>Planlanmış gönderi yok</b>Gönderiler sayfasından yeni bir paylaşım planlayın.</div>';
}

// ---------- Şehirler ----------
async function loadCities() {
  if (!CITIES.length) $('#sehirListe').innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
  CITIES = await api('/api/sehirler');
  $('#sehirListe').innerHTML = CITIES.map((c, i) => `
    <article class="city" data-i="${i}">
      <div class="city-cover">
        ${c.active ? `<img loading="lazy" src="${img(c.name, 'manzara', c.active, 480)}" alt="">` : ''}
        <div class="actions">
          <button class="btn sm" data-a="onizle" title="Tasarımı önizle">Önizle</button>
          <button class="btn sm" data-a="yeni" title="Yeni manzara bul">↻ Değiştir</button>
        </div>
        <div class="title"><h3>${esc(c.name)}</h3><small>${esc(c.credit || (c.active ? 'Kendi görseliniz' : 'Manzara görseli yok'))}</small></div>
      </div>
      <div class="city-body">
        <div class="section-label">Sevkiyat fotoğrafları <span>${c.sevkiyat.length}/2 seçili</span></div>
        <div class="thumbs">
          ${c.sevkiyatFiles.map((f) => `<div class="thumb ${c.sevkiyat.includes(f) ? 'sel' : ''}" data-s="${esc(f)}"><img loading="lazy" src="${img(c.name, 'sevkiyat', f, 240)}"><button class="x" data-ds="${esc(f)}">×</button></div>`).join('')}
          <label class="upload" title="Fotoğraf yükle">+<input type="file" multiple accept="image/*" data-a="upload" hidden></label>
        </div>
        ${c.manzara.length > 1 ? `<details><summary>Önceki manzaralar (${c.manzara.length})</summary><div class="thumbs">
          ${c.manzara.map((f) => `<div class="thumb ${f === c.active ? 'sel' : ''}" data-m="${esc(f)}"><img loading="lazy" src="${img(c.name, 'manzara', f, 240)}"><button class="x" data-dm="${esc(f)}">×</button></div>`).join('')}</div></details>` : ''}
        <details><summary>Gelişmiş ayarlar</summary>
          <label>Ek (boş = otomatik)<input data-f="ek" value="${esc(c.ek)}" placeholder="ya, ye, a, e"></label>
          <label>Görsel arama kelimesi<input data-f="query" value="${esc(c.query)}" placeholder="${esc(c.name)}"></label>
          <button data-a="kaydet" class="btn ghost sm">Kaydet</button>
        </details>
      </div>
    </article>`).join('') || '<div class="panel empty" style="grid-column:1/-1"><b>Henüz şehir yok</b>Yukarıdan bir şehir veya ülke adı yazıp klasör ekleyin; manzara otomatik bulunur.</div>';
}

$('#sehirListe').addEventListener('click', async (e) => {
  const card = e.target.closest('.city'); if (!card) return;
  const c = CITIES[card.dataset.i]; const n = enc(c.name);
  const t = e.target.closest('button,[data-s],[data-m]'); if (!t) return;
  if (t.dataset.a === 'yeni') return busy(t, async () => { await api(`/api/sehirler/${n}/yeni-gorsel`, { method: 'POST' }); toast('Yeni manzara bulundu'); await loadCities(); });
  if (t.dataset.a === 'onizle') return busy(t, async () => { const r = await api(`/api/onizleme/${n}`, { method: 'POST' }); preview('/cikti/' + r.file); });
  if (t.dataset.a === 'kaydet') return busy(t, async () => { await api(`/api/sehirler/${n}`, { method: 'PATCH', json: { ek: $('[data-f=ek]', card).value, query: $('[data-f=query]', card).value } }); toast('Kaydedildi'); await loadCities(); });
  const del = t.dataset.dm ? ['manzara', t.dataset.dm] : t.dataset.ds ? ['sevkiyat', t.dataset.ds] : null;
  if (del) { e.stopPropagation(); if (confirm('Bu fotoğraf silinsin mi?')) { await api(`/api/sehirler/${n}/${del[0]}/${enc(del[1])}`, { method: 'DELETE' }); loadCities(); } return; }
  if (t.dataset.m) { await api(`/api/sehirler/${n}`, { method: 'PATCH', json: { active: t.dataset.m } }); return loadCities(); }
  if (t.dataset.s) {
    let sel = c.sevkiyat.filter((f) => f !== t.dataset.s);
    if (!c.sevkiyat.includes(t.dataset.s)) sel = [...sel, t.dataset.s].slice(-2);
    await api(`/api/sehirler/${n}`, { method: 'PATCH', json: { sevkiyat: sel } }); return loadCities();
  }
});
$('#sehirListe').addEventListener('change', async (e) => {
  if (e.target.dataset.a !== 'upload') return;
  const c = CITIES[e.target.closest('.city').dataset.i]; const fd = new FormData();
  for (const f of e.target.files) fd.append('files', f);
  toast('Yükleniyor…');
  try { await api(`/api/sehirler/${enc(c.name)}/sevkiyat`, { method: 'POST', body: fd }); toast('Fotoğraflar yüklendi'); loadCities(); } catch (err) { toast(err.message, true); }
});
$('#yeniSehir').onsubmit = (e) => { e.preventDefault(); busy($('button', e.target), async () => {
  const r = await api('/api/sehirler', { method: 'POST', json: { name: e.target.name.value } });
  toast(r.warning ? 'Klasör eklendi, ama görsel bulunamadı: ' + r.warning : 'Klasör eklendi, manzara bulundu', !!r.warning);
  e.target.reset(); await loadCities(); }); };

// ---------- Gönderiler ----------
function postRow(p) {
  return `<div class="post" data-id="${p.id}">
    ${p.image_file ? `<img loading="lazy" src="/kucuk/${enc(p.image_file)}?w=240" data-full="/cikti/${enc(p.image_file)}">` : '<div></div>'}
    <div><div class="meta"><b>${esc(p.city)}</b><span class="badge ${p.status}">${STATUS[p.status] || p.status}</span><span class="plat">${PLAT(p.platforms)}</span></div>
      <div class="when">${fmt(p.scheduled_at)}</div>
      <div class="cap">${esc(p.caption)}</div>${p.error ? `<div class="err">${esc(p.error)}</div>` : ''}</div>
    <div class="acts">${p.status !== 'paylasildi' ? `<button class="btn primary sm" data-a="simdi">Şimdi paylaş</button><button class="btn ghost sm" data-a="yenile">Tasarımı yenile</button>` : ''}<button class="btn danger sm" data-a="sil">Sil</button></div>
  </div>`;
}
function renderPosts() {
  const list = POSTS.filter((p) => !FILTER || p.status === FILTER);
  $('#gonderiListe').innerHTML = list.map(postRow).join('') || '<div class="empty"><b>Gönderi yok</b>Soldaki formdan ilk gönderinizi planlayın.</div>';
}
async function loadPosts() {
  [CITIES, POSTS] = await Promise.all([api('/api/sehirler'), api('/api/gonderiler')]);
  const sel = $('#planla select'); const cur = sel.value;
  sel.innerHTML = '<option value="">Şehir seçin…</option>' + CITIES.map((c) => `<option>${esc(c.name)}</option>`).join(''); sel.value = cur;
  if (!$('#planla [name=when]').value) {
    const d = new Date(Date.now() + 86400000); d.setHours(10, 0, 0, 0);
    $('#planla [name=when]').value = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }
  renderPosts();
}
$('#filtre').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; FILTER = b.dataset.f; document.querySelectorAll('#filtre button').forEach((x) => x.classList.toggle('on', x === b)); renderPosts(); };
$('#planla select').onchange = async (e) => {
  const city = e.target.value; const box = $('#planOnizleme');
  if (!city) { box.classList.remove('has'); box.innerHTML = 'Şehir seçince tasarım önizlemesi burada görünür'; return; }
  box.classList.add('has'); box.innerHTML = '<div class="skeleton" style="width:100%;height:100%;min-height:0"></div>';
  const [cap, pv] = await Promise.allSettled([api('/api/aciklama/' + enc(city)), api('/api/onizleme/' + enc(city), { method: 'POST' })]);
  if (cap.status === 'fulfilled') $('#planla textarea').value = cap.value.caption;
  box.innerHTML = pv.status === 'fulfilled' ? `<img src="/kucuk/${enc(pv.value.file)}?w=480" data-full="/cikti/${enc(pv.value.file)}">` : (box.classList.remove('has'), esc(pv.reason.message));
};
$('#planOnizleme').onclick = (e) => { if (e.target.dataset.full) preview(e.target.dataset.full); };
$('#planla').onsubmit = (e) => { e.preventDefault(); const f = e.target; busy($('button.primary', f), async () => {
  const platforms = ['facebook', 'instagram'].filter((p) => f[p].checked);
  await api('/api/gonderiler', { method: 'POST', json: { city: f.city.value, scheduled_at: new Date(f.when.value).toISOString(), caption: f.caption.value, platforms } });
  toast('Gönderi planlandı'); f.reset(); $('#planOnizleme').classList.remove('has'); $('#planOnizleme').innerHTML = 'Şehir seçince tasarım önizlemesi burada görünür'; await loadPosts(); }); };
document.addEventListener('click', (e) => {
  const row = e.target.closest('.post'); if (!row) return; const id = row.dataset.id;
  if (e.target.dataset.full) return preview(e.target.dataset.full);
  const t = e.target.closest('button'); if (!t) return;
  const reload = () => (document.querySelector('#genel.active') ? loadOverview() : loadPosts());
  if (t.dataset.a === 'simdi' && confirm('Bu gönderi şimdi paylaşılsın mı?')) busy(t, async () => { const r = await api(`/api/gonderiler/${id}/simdi`, { method: 'POST' }); toast(r.ok ? 'Paylaşıldı' : r.errors.join(' | '), !r.ok); await reload(); });
  if (t.dataset.a === 'yenile') busy(t, async () => { await api(`/api/gonderiler/${id}/yenile`, { method: 'POST' }); toast('Tasarım yenilendi'); await reload(); });
  if (t.dataset.a === 'sil' && confirm("Gönderi silinsin mi? (Facebook/Instagram'dan silinmez)")) busy(t, async () => { await api(`/api/gonderiler/${id}`, { method: 'DELETE' }); await reload(); });
});

// ---------- Ayarlar ----------
async function loadSettings() {
  const s = await api('/api/ayarlar');
  $('#captionTemplate').value = s.captionTemplate; $('#addCredit').checked = s.addCredit;
  $('#logoOnizleme').innerHTML = s.hasLogo ? `<img src="/logo?t=${Date.now()}">` : 'Logo yok';
  const row = (name, on, extra = '') => `<div class="conn">${name}<span class="${on ? 'on' : 'off'}">${on ? '● Bağlı' : '○ Ayarlanmadı'}${extra}</span></div>`;
  $('#baglantilar').innerHTML = row('Unsplash', s.sources.unsplash) + row('Pexels', s.sources.pexels) + row('Pixabay', s.sources.pixabay) + row('Wikimedia Commons', true)
    + row('Facebook Sayfası', s.meta.page && s.meta.token) + row('Instagram', s.meta.ig && s.meta.token);
}
$('#ayarKaydet').onclick = (e) => busy(e.currentTarget, async () => { await api('/api/ayarlar', { method: 'PUT', json: { captionTemplate: $('#captionTemplate').value, addCredit: $('#addCredit').checked } }); toast('Ayarlar kaydedildi'); });
$('#logoForm input').onchange = async (e) => { try { await api('/api/logo', { method: 'POST', body: new FormData($('#logoForm')) }); toast('Logo yüklendi'); loadSettings(); } catch (err) { toast(err.message, true); } };
$('#metaKontrol').onclick = (e) => busy(e.currentTarget, async () => { $('#metaSonuc').textContent = JSON.stringify(await api('/api/meta-kontrol'), null, 2); });

go(LOADERS[location.hash.slice(1)] ? location.hash.slice(1) : 'genel');
