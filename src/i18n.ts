export type Lang = 'tr' | 'en';

export interface Dict {
  appName: string;
  appSubtitle: string;
  privacyBadge: string;
  demoBtn: string;
  clearAll: string;
  downloadClean: string;
  downloadZip: string;
  heroTitleA: string;
  heroTitleAccent: string;
  heroTitleB: string;
  heroSub: string;
  dropTitle: string;
  dropSub: string;
  selectFiles: string;
  loadDemoHero: string;
  privacyFoot: string;
  warningTitle: string;
  warningSub: string;
  warningMediumTitle: string;
  warningMediumSub: string;
  cleanTitle: string;
  cleanSub: string;
  radarExposed: string;
  radarClean: string;
  radarNoGps: string;
  exifInspectorTitle: string;
  fieldGps: string;
  fieldAltitude: string;
  fieldDevice: string;
  fieldDate: string;
  fieldSoftware: string;
  fieldCamera: string;
  fieldResolution: string;
  wipedBadge: string;
  notFound: string;
  preservedBadge: string;
  addMore: string;
  auditTitle: string;
  riskHigh: string;
  riskMedium: string;
  riskClean: string;
  statTags: string;
  statExifSize: string;
  statServerBytes: string;
  scrubBtn: string;
  scrubAgainBtn: string;
  downloadAgainBtn: string;
  downloadBatchZipBtn: string;
  scrubbingLabel: string;
  autoDownloadLabel: string;
  verifiedProofTitle: string;
  verifiedProofExposed: string;
  verifiedProofClean: string;
  zipFilename: string;
  tagUnit: string;
}

export const I18N: Record<Lang, Dict> = {
  tr: {
    appName: 'Derviş Gizli',
    appSubtitle: 'EXIF & GPS Gizlilik Temizleyici',
    privacyBadge: '0 Byte Sunucuya Gider',
    demoBtn: 'Örnek Fotoğraf',
    clearAll: 'Temizle',
    downloadClean: 'Temiz İndir',
    downloadZip: 'ZIP İndir',
    heroTitleA: 'Fotoğraflarındaki',
    heroTitleAccent: 'Gizli GPS & EXIF',
    heroTitleB: 'Verilerini Tek Tıkla Sil',
    heroSub:
      'Paylaştığın her fotoğrafta ev adresin, telefon modelin ve çekim saatin gizlidir. Sunucuya yüklemeden tarayıcında anında incele ve sil.',
    dropTitle: 'Fotoğraflarını buraya sürükle veya seç',
    dropSub: 'JPG · JPEG · PNG · WebP — Toplu temizleme & ZIP indirme destekli',
    selectFiles: 'Fotoğraf Seç',
    loadDemoHero: 'Örnek Konumlu Fotoğraf Yükle',
    privacyFoot: '100% Tarayıcı İçi · 0 Byte Sunucu · Saf TypeScript Binary Parser · MIT Açık Kaynak',
    warningTitle: 'GİZLİ KONUM BULUNDU!',
    warningSub: 'Bu fotoğraf paylaşılırsa tam GPS koordinatın ve cihaz bilgin açığa çıkar.',
    warningMediumTitle: 'GİZLİ EXIF VERİSİ BULUNDU',
    warningMediumSub: 'Cihaz modeli, yazılım veya çekim tarihi metadata başlığında saklı.',
    cleanTitle: '0 EXIF · %100 TEMİZ',
    cleanSub: 'Tüm GPS, cihaz ve tarih başlıkları (APP1/APP13) silindi · Paylaşıma hazır.',
    radarExposed: 'AÇIK GPS KOORDİNATI',
    radarClean: 'KONUM SİLİNDİ',
    radarNoGps: 'GPS KAYDI YOK',
    exifInspectorTitle: 'Binary EXIF / APP1 İnceleyici',
    fieldGps: 'GPS Konumu',
    fieldAltitude: 'Rakım',
    fieldDevice: 'Cihaz / Model',
    fieldDate: 'Çekim Tarihi',
    fieldSoftware: 'Yazılım',
    fieldCamera: 'Lens & Pozlama',
    fieldResolution: 'Boyut & Kalite',
    wipedBadge: 'SİLİNDİ',
    notFound: 'Yok',
    preservedBadge: 'KORUNDU',
    addMore: '+ Fotoğraf Ekle',
    auditTitle: 'Gizlilik Denetimi',
    riskHigh: 'KRİTİK RİSK',
    riskMedium: 'ORTA RİSK',
    riskClean: '%100 GÜVENLİ',
    statTags: 'Gizli EXIF Alanı',
    statExifSize: 'Metadata Boyutu',
    statServerBytes: 'Sunucuya Giden',
    scrubBtn: 'Tek Tıkla Temizle & İndir',
    scrubAgainBtn: 'Tümünü Temizle & İndir',
    downloadAgainBtn: 'Temiz JPEG İndir',
    downloadBatchZipBtn: 'Tümünü ZIP İndir',
    scrubbingLabel: 'Temizleniyor...',
    autoDownloadLabel: 'Temizleyince otomatik indir',
    verifiedProofTitle: 'Binary Doğrulama',
    verifiedProofExposed: 'APP1 EXIF başlığı aktif — temizlenmeyi bekliyor',
    verifiedProofClean: 'Doğrulandı: 0 APP1 · 0 APP13 · 0 Byte Sunucu',
    zipFilename: 'dervis-gizli-temiz-fotograflar.zip',
    tagUnit: 'alan',
  },
  en: {
    appName: 'Derviş Gizli',
    appSubtitle: 'EXIF & GPS Privacy Scrubber',
    privacyBadge: '0 Bytes Sent to Server',
    demoBtn: 'Demo Photo',
    clearAll: 'Clear',
    downloadClean: 'Download Clean',
    downloadZip: 'Download ZIP',
    heroTitleA: 'Wipe Hidden',
    heroTitleAccent: 'GPS & EXIF',
    heroTitleB: 'Metadata in One Click',
    heroSub:
      'Every photo you share leaks exact GPS coordinates, phone model, and timestamps. Inspect and scrub locally in your browser with zero uploads.',
    dropTitle: 'Drag & drop photos here or browse',
    dropSub: 'JPG · JPEG · PNG · WebP — Batch scrubbing & ZIP download supported',
    selectFiles: 'Select Photos',
    loadDemoHero: 'Load Demo Geo-Tagged Photo',
    privacyFoot: '100% In-Browser · 0 Bytes Server · Pure TypeScript Binary Parser · MIT Open Source',
    warningTitle: 'HIDDEN GPS LOCATION FOUND!',
    warningSub: 'Sharing this photo exposes your exact GPS coordinates and device fingerprint.',
    warningMediumTitle: 'HIDDEN EXIF METADATA FOUND',
    warningMediumSub: 'Camera model, software, or timestamp detected inside JPEG headers.',
    cleanTitle: '0 EXIF · 100% CLEAN',
    cleanSub: 'All GPS, device, and timestamp headers (APP1/APP13) stripped · Safe to share.',
    radarExposed: 'EXPOSED GPS PIN',
    radarClean: 'LOCATION WIPED',
    radarNoGps: 'NO GPS TAG',
    exifInspectorTitle: 'Binary EXIF / APP1 Inspector',
    fieldGps: 'GPS Location',
    fieldAltitude: 'Altitude',
    fieldDevice: 'Camera / Device',
    fieldDate: 'Date Taken',
    fieldSoftware: 'Software',
    fieldCamera: 'Lens & Exposure',
    fieldResolution: 'Dimensions & Size',
    wipedBadge: 'WIPED',
    notFound: 'None',
    preservedBadge: 'KEPT',
    addMore: '+ Add Photos',
    auditTitle: 'Privacy Audit',
    riskHigh: 'HIGH RISK',
    riskMedium: 'MEDIUM RISK',
    riskClean: '100% SAFE',
    statTags: 'Hidden EXIF Tags',
    statExifSize: 'Metadata Size',
    statServerBytes: 'Sent to Server',
    scrubBtn: 'Scrub EXIF & Download',
    scrubAgainBtn: 'Scrub All & Download',
    downloadAgainBtn: 'Download Clean JPEG',
    downloadBatchZipBtn: 'Download All ZIP',
    scrubbingLabel: 'Scrubbing...',
    autoDownloadLabel: 'Auto-download after scrub',
    verifiedProofTitle: 'Binary Verification',
    verifiedProofExposed: 'APP1 EXIF header detected — waiting to scrub',
    verifiedProofClean: 'Verified: 0 APP1 · 0 APP13 · 0 Bytes Server',
    zipFilename: 'dervis-gizli-clean-photos.zip',
    tagUnit: 'tags',
  },
};

export function detectInitialLang(): Lang {
  if (typeof window === 'undefined') return 'tr';
  const param = new URLSearchParams(window.location.search).get('lang');
  if (param === 'en' || param === 'tr') return param;
  try {
    const saved = localStorage.getItem('dervis-gizli-lang');
    if (saved === 'en' || saved === 'tr') return saved;
  } catch {
    // ignore
  }
  return 'tr';
}
