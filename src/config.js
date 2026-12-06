const path = require('path');

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));

module.exports = {
  PORT: Number(process.env.PORT || 3000),
  DATA_DIR,
  CITIES_DIR: path.join(DATA_DIR, 'sehirler'),
  RENDERS_DIR: path.join(DATA_DIR, 'cikti'),
  ASSETS_DIR: path.join(DATA_DIR, 'varliklar'), // logo.png buraya
  PUBLIC_URL: (process.env.PUBLIC_URL || '').replace(/\/$/, ''),
  ADMIN_USER: process.env.ADMIN_USER || 'admin',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || '',
  TZ: process.env.TZ || 'Europe/Istanbul',
  keys: {
    unsplash: process.env.UNSPLASH_ACCESS_KEY || '',
    pexels: process.env.PEXELS_API_KEY || '',
    pixabay: process.env.PIXABAY_API_KEY || '',
  },
  meta: {
    graphVersion: process.env.META_GRAPH_VERSION || 'v21.0',
    pageId: process.env.META_PAGE_ID || '',
    pageToken: process.env.META_PAGE_TOKEN || '',
    igUserId: process.env.META_IG_USER_ID || '',
    appId: process.env.META_APP_ID || '',
    appSecret: process.env.META_APP_SECRET || '',
    configId: process.env.META_CONFIG_ID || '', // Facebook Login for Business yapılandırma kimliği
  },
};
