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
module.exports = { get, set };
