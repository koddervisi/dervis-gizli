# Derviş Gizli — Fotoğraf EXIF & GPS Konum İnceleyici ve Tek Tıkla Temizleyici

![Derviş Gizli Kapak](assets/cover.png)

> **Canlı Kullan (Türkçe):** https://koddervisi.github.io/dervis-gizli/  
> **Live App (English):** https://koddervisi.github.io/dervis-gizli/?lang=en

Paylaştığın her fotoğrafın içine gizlenen GPS koordinatı, telefon modeli, lens ve çekim saati verilerini **sunucuya tek bir byte bile yüklemeden** tarayıcında inceleyip tek tıkla silen, **%100 tarayıcı içi, üyeliksiz, çift dilli (`TR` / `EN`) ve açık kaynak (0 TL)** gizlilik aracı.

---

## Türkçe — Neden Derviş Gizli?

- **0 Byte Sunucuya Gider:** Fotoğrafların cihazından asla çıkmaz; saf TypeScript binary JPEG/EXIF okuyucu ve temizleyici tamamen kendi tarayıcında çalışır.
- **Gerçek Binary EXIF / GPS İnceleyici:** JPEG `APP1` (TIFF/IFD0/Exif/GPS Sub-IFD) başlıklarını doğrudan byte seviyesinde çözer; gizli GPS enlem-boylam, rakım, telefon modeli, yazılım ve çekim tarihini anında açığa çıkarır.
- **Tek Tıkla Kayıpsız Temizleme + Toplu ZIP:** Tüm `APP1` (EXIF/XMP), `APP12`, `APP13` (IPTC/Photoshop) ve `COM` başlıklarını kayıpsız siler, sonucu yeniden binary doğrulamadan geçirip (`0 EXIF · %100 TEMİZ`) indirir.
- **Yerleşik Konumlu Demo Fotoğraf:** Tek tıkla gerçek EXIF GPS başlığı gömülü örnek İstanbul fotoğrafı üretip temizleme akışını anında test edebilirsin.

---

## English — Why Derviş Gizli?

An open-source, **100% browser-only, zero-upload, bilingual (`TR` / `EN`) Photo EXIF & GPS Location Inspector and One-Click Privacy Scrubber**.

- **0 Bytes Sent to Any Server:** Photos never leave your device — powered by a pure TypeScript binary JPEG/TIFF EXIF parser and scrubber running locally.
- **Real Binary EXIF & GPS Inspector:** Parses JPEG `APP1` IFD0, Exif, and GPS Sub-IFDs to expose hidden coordinates, altitude, camera make/model, software, and timestamps.
- **One-Click Lossless Scrubbing & Batch ZIP:** Strips all `APP1` (EXIF/XMP), `APP12`, `APP13` (IPTC), and `COM` segments, re-verifies `0 EXIF · 100% CLEAN`, and downloads clean JPEGs or a batch ZIP.
- **Built-In Geo-Tagged Demo Photo:** Generate a real JPEG binary with embedded synthetic GPS EXIF in one click to verify detection and scrubbing immediately.

---

## Yerel Kurulum / Local Setup

```bash
git clone https://github.com/koddervisi/dervis-gizli.git
cd dervis-gizli
npm install
npm run dev
```

### Derleme ve Test / Build & Test

```bash
npm test
npm run build
npm run preview
```

## Lisans / License

[MIT](LICENSE) — Yazılımcı Derviş (`@koddervisi`)
