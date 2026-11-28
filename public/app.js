const $ = (s, el = document) => el.querySelector(s);
const enc = encodeURIComponent;
let CITIES = [];

function toast(msg, ms = 3500) { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => (t.style.display = 'none'), ms); }
async function api(url, opts = {}) {
  if (opts.json) { opts.body = JSON.stringify(opts.json); opts.headers = { 'Content-Type': 'application/json' }; }
  const r = await fetch(url, opts); if (r.status === 401) { location.href = '/giris'; return; } const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || r.statusText); return j;
}
const busy = async (btn, fn) => { btn.disabled = true; try { await fn(); } catch (e) { toast('Hata: ' + e.message, 6000); } finally { btn.disabled = false; } };
function preview(src) { const d = $('#onizleme'); $('img', d).src = src; d.showModal(); }
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

document.querySelectorAll('nav button').forEach((b) => b.onclick = () => {
  document.querySelectorAll('nav button, .tab').forEach((x) => x.classList.remove('active'));
  b.classList.add('active'); $('#' + b.dataset.tab).classList.add('active');
  ({ sehirler: loadCities, gonderiler: loadPosts, ayarlar: loadSettings })[b.dataset.tab]();
});

// ---------- Şehirler ----------
async function loadCities() {
  CITIES = await api('/api/sehirler');
  $('#sehirListe').innerHTML = CITIES.map((c, i) => `
    <div class="card" data-i="${i}">
      <h3>${esc(c.name)}</h3>
      ${c.active ? `<img class="bg" src="/dosya/${enc(c.name)}/manzara/${enc(c.active)}">` : '<div class="bg"></div>'}
      <p class="muted">${esc(c.credit || 'Manzara görseli yok')}</p>
      <div class="actions">
        <button data-a="yeni">Görseli değiştir</button>
        <button data-a="onizle" class="ghost">Tasarımı önizle</button>
      </div>
      ${c.manzara.length > 1 ? `<p class="muted">Önceki manzaralar (seçmek için tıkla):</p>
      <div class="thumbs">${c.manzara.map((f) => `<div><img data-m="${esc(f)}" class="${f === c.active ? 'sel' : ''}" src="/dosya/${enc(c.name)}/manzara/${enc(f)}"><button class="x" data-dm="${esc(f)}">×</button></div>`).join('')}</div>` : ''}
      <p><b>Sevkiyat fotoğrafları</b> <span class="muted">(tasarımda kullanılacak 2 tanesini seç)</span></p>
      <div class="thumbs">${c.sevkiyatFiles.map((f) => `<div><img data-s="${esc(f)}" class="${c.sevkiyat.includes(f) ? 'sel' : ''}" src="/dosya/${enc(c.name)}/sevkiyat/${enc(f)}"><button class="x" data-ds="${esc(f)}">×</button></div>`).join('') || '<span class="muted">Henüz yok</span>'}</div>
      <input type="file" multiple accept="image/*" data-a="upload">
      <details><summary class="muted">Gelişmiş</summary>
        <label>Ek (otomatik: ${esc(c.name)} → ${esc(c.ek || 'otomatik')}) <input data-f="ek" value="${esc(c.ek)}" placeholder="ör. ya, ye, a, e"></label>
        <label>Görsel arama kelimesi <input data-f="query" value="${esc(c.query)}" placeholder="${esc(c.name)} landscape"></label>
        <button data-a="kaydet" class="ghost">Kaydet</button>
      </details>
    </div>`).join('') || '<p>Henüz klasör yok. Yukarıdan bir şehir ekleyin.</p>';
}

$('#sehirListe').addEventListener('click', async (e) => {
  const card = e.target.closest('.card'); if (!card) return;
  const c = CITIES[card.dataset.i]; const n = enc(c.name); const t = e.target;
  if (t.dataset.a === 'yeni') return busy(t, async () => { await api(`/api/sehirler/${n}/yeni-gorsel`, { method: 'POST' }); toast('Yeni görsel bulundu'); loadCities(); });
  if (t.dataset.a === 'onizle') return busy(t, async () => { const r = await api(`/api/onizleme/${n}`, { method: 'POST' }); preview('/cikti/' + r.file); });
  if (t.dataset.a === 'kaydet') return busy(t, async () => { await api(`/api/sehirler/${n}`, { method: 'PATCH', json: { ek: $('[data-f=ek]', card).value, query: $('[data-f=query]', card).value } }); toast('Kaydedildi'); loadCities(); });
  if (t.dataset.m) { await api(`/api/sehirler/${n}`, { method: 'PATCH', json: { active: t.dataset.m } }); return loadCities(); }
  if (t.dataset.s) {
    let sel = c.sevkiyat.filter((f) => f !== t.dataset.s);
    if (!c.sevkiyat.includes(t.dataset.s)) sel = [...sel, t.dataset.s].slice(-2);
    await api(`/api/sehirler/${n}`, { method: 'PATCH', json: { sevkiyat: sel } }); return loadCities();
  }
  const del = t.dataset.dm ? ['manzara', t.dataset.dm] : t.dataset.ds ? ['sevkiyat', t.dataset.ds] : null;
  if (del && confirm('Bu fotoğraf silinsin mi?')) { await api(`/api/sehirler/${n}/${del[0]}/${enc(del[1])}`, { method: 'DELETE' }); loadCities(); }
});
$('#sehirListe').addEventListener('change', async (e) => {
  if (e.target.dataset.a !== 'upload') return;
  const c = CITIES[e.target.closest('.card').dataset.i]; const fd = new FormData();
  for (const f of e.target.files) fd.append('files', f);
  try { await api(`/api/sehirler/${enc(c.name)}/sevkiyat`, { method: 'POST', body: fd }); toast('Yüklendi'); loadCities(); } catch (err) { toast('Hata: ' + err.message); }
});
$('#yeniSehir').onsubmit = (e) => { e.preventDefault(); const b = $('button', e.target); busy(b, async () => {
  toast('Görsel aranıyor…'); const r = await api('/api/sehirler', { method: 'POST', json: { name: e.target.name.value } });
  if (r.warning) toast('Klasör eklendi ama görsel bulunamadı: ' + r.warning, 7000); else toast('Eklendi');
  e.target.reset(); loadCities(); }); };

// ---------- Gönderiler ----------
const STATUS = { planlandi: 'Planlandı', paylasiliyor: 'Paylaşılıyor', paylasildi: 'Paylaşıldı', hata: 'Hata' };
async function loadPosts() {
  CITIES = await api('/api/sehirler');
  const sel = $('#planla select'); const cur = sel.value;
  sel.innerHTML = '<option value="">Seçin…</option>' + CITIES.map((c) => `<option>${esc(c.name)}</option>`).join(''); sel.value = cur;
  const posts = await api('/api/gonderiler');
  $('#gonderiListe').innerHTML = posts.map((p) => `
    <div class="card post" data-id="${p.id}">
      ${p.image_file ? `<img src="/cikti/${enc(p.image_file)}">` : ''}
      <div class="body"><b>${esc(p.city)}</b> · ${new Date(p.scheduled_at).toLocaleString('tr-TR')} · ${esc(p.platforms)}
 <span class="badge ${p.status}">${STATUS[p.status] || p.status}</span>${p.error ? `\n<span style="color:#b3261e">${esc(p.error)}</span>` : ''}
${esc(p.caption)}</div>
      <div class="actions" style="flex-direction:column">
        ${p.status !== 'paylasildi' ? `<button data-a="simdi">Şimdi paylaş</button><button data-a="yenile" class="ghost">Tasarımı yenile</button>` : ''}
        <button data-a="sil" class="danger">Sil</button>
      </div>
    </div>`).join('') || '<p class="muted">Planlanmış gönderi yok.</p>';
}
$('#planla select').onchange = async (e) => { if (!e.target.value) return; const r = await api('/api/aciklama/' + enc(e.target.value)); $('#planla textarea').value = r.caption; };
$('#planla').onsubmit = (e) => { e.preventDefault(); const f = e.target; busy($('button', f), async () => {
  const platforms = ['facebook', 'instagram'].filter((p) => f[p].checked);
  await api('/api/gonderiler', { method: 'POST', json: { city: f.city.value, scheduled_at: new Date(f.when.value).toISOString(), caption: f.caption.value, platforms } });
  toast('Planlandı'); f.reset(); loadPosts(); }); };
$('#gonderiListe').addEventListener('click', (e) => {
  const card = e.target.closest('.post'); if (!card) return; const id = card.dataset.id; const t = e.target;
  if (t.tagName === 'IMG') return preview(t.src);
  if (t.dataset.a === 'simdi' && confirm('Bu gönderi şimdi paylaşılsın mı?')) busy(t, async () => { const r = await api(`/api/gonderiler/${id}/simdi`, { method: 'POST' }); toast(r.ok ? 'Paylaşıldı' : 'Hata: ' + r.errors.join(' | '), 7000); loadPosts(); });
  if (t.dataset.a === 'yenile') busy(t, async () => { await api(`/api/gonderiler/${id}/yenile`, { method: 'POST' }); loadPosts(); });
  if (t.dataset.a === 'sil' && confirm('Gönderi silinsin mi? (Facebook/Instagram\'dan silinmez)')) busy(t, async () => { await api(`/api/gonderiler/${id}`, { method: 'DELETE' }); loadPosts(); });
});

// ---------- Ayarlar ----------
async function loadSettings() {
  const s = await api('/api/ayarlar');
  $('#captionTemplate').value = s.captionTemplate; $('#addCredit').checked = s.addCredit;
  $('#logoDurum').textContent = s.hasLogo ? '✓ Logo yüklü' : 'Logo yok, yerine "ÖZAY" yazısı kullanılıyor.';
  const ok = (v) => (v ? '✓' : '✗');
  $('#baglantilar').innerHTML = `<p>Görsel kaynakları: Unsplash ${ok(s.sources.unsplash)} · Pexels ${ok(s.sources.pexels)} · Pixabay ${ok(s.sources.pixabay)} · Wikimedia ✓</p>
    <p>Meta: Sayfa ID ${ok(s.meta.page)} · Instagram ID ${ok(s.meta.ig)} · Token ${ok(s.meta.token)} · Genel adres ${esc(s.meta.publicUrl || '✗')}</p>`;
}
$('#ayarKaydet').onclick = (e) => busy(e.target, async () => { await api('/api/ayarlar', { method: 'PUT', json: { captionTemplate: $('#captionTemplate').value, addCredit: $('#addCredit').checked } }); toast('Kaydedildi'); });
$('#logoForm').onsubmit = (e) => { e.preventDefault(); busy($('button', e.target), async () => { await api('/api/logo', { method: 'POST', body: new FormData(e.target) }); toast('Logo yüklendi'); loadSettings(); }); };
$('#metaKontrol').onclick = (e) => busy(e.target, async () => { $('#metaSonuc').textContent = JSON.stringify(await api('/api/meta-kontrol'), null, 2); });

loadCities();
