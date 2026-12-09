// Panelde hızlı görünmesi için küçültülmüş önizleme görselleri (önbellekli)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { loadImage, createCanvas } = require('@napi-rs/canvas');
const { DATA_DIR } = require('./config');

const CACHE = path.join(DATA_DIR, 'onbellek');
fs.mkdirSync(CACHE, { recursive: true });
const SIZES = [240, 480, 960];

async function thumb(src, width) {
  const w = SIZES.find((s) => s >= Number(width)) || 480;
  const st = fs.statSync(src);
  const key = crypto.createHash('sha1').update(`${src}|${st.mtimeMs}|${w}`).digest('hex');
  const out = path.join(CACHE, key + '.jpg');
  if (fs.existsSync(out)) return out;
  const img = await loadImage(src);
  const s = Math.min(1, w / img.width);
  const c = createCanvas(Math.round(img.width * s), Math.round(img.height * s));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  fs.writeFileSync(out, await c.encode('jpeg', 82));
  return out;
}

// Büyük fotoğrafları diske kaydetmeden önce küçült (en uzun kenar maxDim, JPEG)
async function shrinkBuffer(input, maxDim = 2048, quality = 88) {
  const img = await loadImage(input);
  const s = Math.min(1, maxDim / Math.max(img.width, img.height));
  const c = createCanvas(Math.round(img.width * s), Math.round(img.height * s));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.encode('jpeg', quality);
}

module.exports = { thumb, shrinkBuffer };
