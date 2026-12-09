const fs = require('fs');
const path = require('path');
const { DATA_DIR } = require('./config');
const FILE = path.join(DATA_DIR, 'ayarlar.json');

const DEFAULTS = {
  captionTemplate: 'Sevkiyatımız {SEHIR_EK} ulaştı! 🚚\n\nÖzay Plise ürünleri artık {Sehir} yolunda. Siparişleriniz için bize ulaşın.\n\n#özayplise #plise #sevkiyat #{sehir_etiket}',
  addCredit: true, // Görsel sahibine teşekkür satırını açıklamaya ekle
};

function get() {
  try { return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; } catch { return { ...DEFAULTS }; }
}
function set(patch) {
  const s = { ...get(), ...patch };
  fs.writeFileSync(FILE, JSON.stringify(s, null, 2));
  return s;
}
// "Değerli {SEHIR_EK} bayimize" yanlışlıkla "Ankara'ya bayimize" çıkıyordu: bayi önünde yalın ad olmalı
try {
  const cur = get().captionTemplate; const fixed = cur.replace(/\{SEHIR_EK\}(\s+bayi)/gi, '{Sehir}$1');
  if (fixed !== cur && fs.existsSync(FILE)) set({ captionTemplate: fixed });
} catch {}
// İngilizce satırda ("Congratulations ... dealer") Türkçe ad yerine İngilizce ad kullanılsın: Almanya → Germany
try {
  const cur = get().captionTemplate;
  const fixed = cur.split('\n').map((l) => (/congratulations|dealer|our dear/i.test(l) ? l.replaceAll('{SEHIR}', '{CITY}').replaceAll('{Sehir}', '{City}').replace(/\{SEHIR_EK\}/g, '{CITY}') : l)).join('\n');
  if (fixed !== cur && fs.existsSync(FILE)) set({ captionTemplate: fixed });
} catch {}

module.exports = { get, set };
