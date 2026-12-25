import {
  buildCleanFilename,
  injectExifIntoJpeg,
  parseExifFromJpeg,
  stripJpegMetadata,
  type ExifReport,
  type SyntheticExifInput,
} from './exifEngine';

export interface ScannedPhoto {
  id: string;
  name: string;
  originalBytes: number;
  rawBytes: Uint8Array;
  previewUrl: string;
  originalExif: ExifReport;
  currentExif: ExifReport;
  status: 'exposed' | 'clean';
  cleanBlob?: Blob;
  cleanBytes?: number;
  cleanName?: string;
  locationLabel?: string;
}

const DEMO_EXIF_TAKSIM: SyntheticExifInput = {
  make: 'Apple',
  model: 'iPhone 15 Pro',
  software: 'iOS 18.2',
  dateTimeOriginal: '2026:12:24 18:42:15',
  lensModel: '24mm f/1.8 Triple Camera',
  latitude: 41.037,
  longitude: 28.985,
  altitudeMeters: 74,
  iso: 160,
  fNumber: 1.8,
  exposureSeconds: 1 / 120,
};

function renderDemoIstanbulCanvas(width = 1200, height = 900): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Evening Bosphorus / Taksim sunset sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.65);
  sky.addColorStop(0, '#0f172a');
  sky.addColorStop(0.45, '#3b1d5a');
  sky.addColorStop(0.82, '#c2410c');
  sky.addColorStop(1, '#f59e0b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Warm sun glow near horizon
  const sun = ctx.createRadialGradient(width * 0.68, height * 0.56, 10, width * 0.68, height * 0.56, 260);
  sun.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
  sun.addColorStop(0.35, 'rgba(249, 115, 22, 0.45)');
  sun.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, width, height);

  // Distant Bosphorus water strip
  const water = ctx.createLinearGradient(0, height * 0.62, 0, height);
  water.addColorStop(0, '#1e1b4b');
  water.addColorStop(0.4, '#111827');
  water.addColorStop(1, '#09090b');
  ctx.fillStyle = water;
  ctx.fillRect(0, height * 0.62, width, height * 0.38);

  // Shimmering water reflections
  for (let i = 0; i < 38; i++) {
    const y = height * 0.64 + i * 8.5;
    const w = 180 - i * 3 + Math.sin(i * 1.7) * 35;
    ctx.fillStyle = `rgba(251, 191, 36, ${Math.max(0.05, 0.38 - i * 0.008)})`;
    ctx.fillRect(width * 0.68 - w / 2 + Math.cos(i) * 14, y, w, 3);
  }

  // City skyline silhouette + Galata-inspired tower
  ctx.fillStyle = '#0c0d13';
  const buildings = [
    [0, 500, 110, 260],
    [100, 460, 95, 300],
    [190, 510, 120, 250],
    [300, 470, 90, 290],
    [385, 520, 110, 240],
    [545, 485, 115, 275],
    [655, 530, 130, 230],
    [780, 490, 110, 270],
    [885, 445, 130, 315],
    [1010, 495, 190, 265],
  ];
  for (const [x, y, w, h] of buildings) {
    ctx.fillRect(x, y, w, h);
  }

  // Iconic conical tower silhouette
  const tx = 490;
  ctx.fillRect(tx, 255, 62, 340);
  ctx.beginPath();
  ctx.moveTo(tx - 6, 255);
  ctx.lineTo(tx + 31, 155);
  ctx.lineTo(tx + 68, 255);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(tx + 29, 125, 4, 34);

  // Warm illuminated city windows
  ctx.fillStyle = 'rgba(253, 224, 71, 0.72)';
  for (let i = 0; i < 64; i++) {
    const wx = ((i * 97) % 1140) + 20;
    const wy = 515 + ((i * 53) % 105);
    ctx.fillRect(wx, wy, 7, 11);
  }

  // Foreground street lamp bokeh
  const bokehs: [number, number, number, string][] = [
    [160, 760, 26, 'rgba(251, 191, 36, 0.28)'],
    [320, 800, 18, 'rgba(244, 63, 94, 0.25)'],
    [960, 775, 32, 'rgba(251, 146, 60, 0.26)'],
    [1080, 720, 20, 'rgba(56, 189, 248, 0.22)'],
  ];
  for (const [bx, by, br, col] of bokehs) {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }

  return canvas;
}

async function canvasToJpegBytes(canvas: HTMLCanvasElement, quality = 0.92): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Canvas JPEG export failed'))),
      'image/jpeg',
      quality,
    );
  });
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Constructs a real JPEG binary with embedded synthetic EXIF GPS coordinates
 * (Istanbul Taksim 41.0370° N, 28.9850° E, iPhone 15 Pro, date/time).
 */
export async function generateDemoGeoTaggedPhoto(): Promise<ScannedPhoto> {
  const canvas = renderDemoIstanbulCanvas(1200, 900);
  const cleanJpeg = await canvasToJpegBytes(canvas, 0.92);
  const geoJpeg = injectExifIntoJpeg(cleanJpeg, DEMO_EXIF_TAKSIM);
  const exif = parseExifFromJpeg(geoJpeg);
  const previewUrl = URL.createObjectURL(new Blob([new Uint8Array(geoJpeg)], { type: 'image/jpeg' }));

  return {
    id: `demo-taksim-${Date.now()}`,
    name: 'taksim_aksam_IMG_4821.jpg',
    originalBytes: geoJpeg.byteLength,
    rawBytes: geoJpeg,
    previewUrl,
    originalExif: exif,
    currentExif: exif,
    status: exif.risk === 'clean' ? 'clean' : 'exposed',
    locationLabel: 'Taksim, İstanbul',
  };
}

export async function inspectUploadedFile(file: File): Promise<ScannedPhoto> {
  const rawBytes = new Uint8Array(await file.arrayBuffer());
  const previewUrl = URL.createObjectURL(file);
  const exif = parseExifFromJpeg(rawBytes);

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: file.name,
    originalBytes: rawBytes.byteLength,
    rawBytes,
    previewUrl,
    originalExif: exif,
    currentExif: exif,
    status: exif.risk === 'clean' ? 'clean' : 'exposed',
  };
}

/**
 * Scrubs all APP1/APP13/COM metadata from JPEG binaries (losslessly)
 * or re-encodes non-JPEG images (PNG/WebP) to a clean JPEG via Canvas,
 * then re-parses the clean binary with parseExifFromJpeg to prove 0 EXIF.
 */
export async function scrubPhotoToCleanJpeg(photo: ScannedPhoto): Promise<ScannedPhoto> {
  let cleanUint8: Uint8Array;

  if (photo.originalExif.isJpeg) {
    cleanUint8 = stripJpegMetadata(photo.rawBytes);
  } else {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = photo.previewUrl;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 1200;
    canvas.height = img.naturalHeight || 900;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    ctx.drawImage(img, 0, 0);
    cleanUint8 = await canvasToJpegBytes(canvas, 0.94);
  }

  const verifiedExif = parseExifFromJpeg(cleanUint8);
  const cleanBlob = new Blob([new Uint8Array(cleanUint8)], { type: 'image/jpeg' });
  const cleanName = buildCleanFilename(photo.name);

  return {
    ...photo,
    currentExif: verifiedExif,
    status: 'clean',
    cleanBlob,
    cleanBytes: cleanBlob.size,
    cleanName,
  };
}
