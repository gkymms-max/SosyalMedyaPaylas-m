# Sosyal Paylaşım

Canva'daki "Sevkiyatımız ŞEHİR'E" tasarımını otomatik üretir ve seçilen tarihte Facebook Sayfasına ve Instagram hesabına paylaşır.

## Nasıl çalışır

- **Şehirler:** Her şehir/ülke bir klasördür: `sehirler/<Şehir>/manzara` ve `sehirler/<Şehir>/sevkiyat`.
  - Klasör eklenince uygulama Unsplash, Pexels, Pixabay ve Wikimedia Commons'tan kaliteli bir manzara bulur.
  - "Görseli değiştir" daha önce kullanılmamış yeni bir görsel getirir. Eski görseller saklanır, tıklayıp geri seçilebilir.
  - Sevkiyat fotoğraflarını sen yüklersin; tasarımda kullanılacak 2 tanesini seçersin.
- **Tasarım:** 1080x1350. Manzara arka plan, iki çerçeveli sevkiyat fotoğrafı, logo, "Sevkiyatımız" ve sarı şehir adı.
  Türkçe ek otomatik: İZMİR'E, KAYSERİ'YE, ANKARA'YA (gerekirse şehir ayarından değiştirilebilir).
- **Gönderiler:** Şehir + tarih + açıklama seç. Sunucu her dakika kontrol eder, zamanı gelince paylaşır.

## Kurulum (Railway)

1. Railway'de **New Project → Deploy from GitHub repo** ile bu depoyu seç.
2. Servise bir **Volume** ekle, bağlama yolu `/data`.
3. **Variables** bölümüne `.env.example` içindeki değişkenleri gir (`DATA_DIR=/data`, güçlü bir `ADMIN_PASSWORD`).
4. **Settings → Networking → Generate Domain** ile adres al ve `PUBLIC_URL` olarak gir.
5. Paneli aç, Ayarlar'dan logoyu yükle.

## Görsel API anahtarları (ücretsiz)

- Unsplash: https://unsplash.com/developers → New Application → Access Key
- Pexels: https://www.pexels.com/api/ → Your API Key
- Pixabay: https://pixabay.com/api/docs/ (giriş yapınca anahtar sayfada görünür)

Lisanslar ticari kullanıma izin verir. Unsplash ve Wikimedia (CC BY/BY-SA) fotoğrafçı adının belirtilmesini ister;
uygulama bunu açıklamanın sonuna otomatik ekler (Ayarlar'dan kapatılabilir).

## Meta bağlantısı

Gerekenler: Instagram hesabı **İşletme** veya **İçerik Üreticisi** olmalı ve bir **Facebook Sayfasına bağlı** olmalı.

1. https://developers.facebook.com → **Uygulama oluştur** → tür: **İşletme (Business)**.
2. Ürün olarak **Instagram Graph API** / **Facebook Login for Business** ekle.
3. **Graph API Explorer**'da uygulamanı seç, şu izinlerle kullanıcı tokenı al:
   `pages_show_list, pages_read_engagement, pages_manage_posts, instagram_basic, instagram_content_publish, business_management`
4. Tokenı **Access Token Debugger**'da "Extend" ile uzun ömürlü yap.
5. Explorer'da `me/accounts` sorgula: sayfanın `id` → `META_PAGE_ID`, sayfanın `access_token` → `META_PAGE_TOKEN`
   (uzun ömürlü kullanıcı tokenından alınan sayfa tokenının süresi dolmaz).
6. `<SAYFA_ID>?fields=instagram_business_account` sorgula → `META_IG_USER_ID`.
7. Panelde Ayarlar → "bağlantıyı test et".

Sadece kendi hesaplarına paylaşım yaptığın ve uygulamanın yöneticisi sen olduğun için Meta uygulama incelemesi gerekmez.

## Yerel çalıştırma

```
npm install
ADMIN_PASSWORD=birsey npm start
# http://localhost:3000
```
