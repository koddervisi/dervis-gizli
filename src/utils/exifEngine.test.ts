import assert from 'node:assert/strict';
import {
  buildCleanFilename,
  injectExifIntoJpeg,
  parseExifFromJpeg,
  stripJpegMetadata,
  type SyntheticExifInput,
} from './exifEngine.ts';

// Minimal valid JPEG skeleton with SOF0 (1200x900) + SOS + EOI
function makeMinimalJpeg(width = 1200, height = 900): Uint8Array {
  const buf = new Uint8Array([
    0xff, 0xd8, // SOI
    0xff, 0xc0, 0x00, 0x0b, // SOF0, length 11
    0x08, // precision
    (height >> 8) & 0xff, height & 0xff,
    (width >> 8) & 0xff, width & 0xff,
    0x01, 0x01, 0x11, 0x00, // 1 component
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, // SOS
    0xaa, 0xbb, 0xcc, // dummy scan payload
    0xff, 0xd9, // EOI
  ]);
  return buf;
}

const sampleMeta: SyntheticExifInput = {
  make: 'Apple',
  model: 'iPhone 15 Pro',
  software: 'iOS 18.2',
  dateTimeOriginal: '2026:12:24 18:42:15',
  lensModel: 'iPhone 15 Pro 24mm f/1.8',
  latitude: 41.037,
  longitude: 28.985,
  altitudeMeters: 74,
  iso: 160,
  fNumber: 1.8,
  exposureSeconds: 1 / 120,
};

// 1. Clean JPEG reports 0 EXIF and clean risk
const baseJpeg = makeMinimalJpeg(1200, 900);
const cleanReport = parseExifFromJpeg(baseJpeg);
assert.equal(cleanReport.isJpeg, true);
assert.equal(cleanReport.width, 1200);
assert.equal(cleanReport.height, 900);
assert.equal(cleanReport.risk, 'clean');
assert.equal(cleanReport.tagCount, 0);
assert.equal(cleanReport.hasExifApp1, false);

// 2. Inject real APP1/EXIF + GPS into JPEG and verify binary parser extracts every field accurately
const geoJpeg = injectExifIntoJpeg(baseJpeg, sampleMeta);
const geoReport = parseExifFromJpeg(geoJpeg);
assert.equal(geoReport.isJpeg, true);
assert.equal(geoReport.hasExifApp1, true);
assert.equal(geoReport.risk, 'high');
assert.equal(geoReport.make, 'Apple');
assert.equal(geoReport.model, 'iPhone 15 Pro');
assert.equal(geoReport.software, 'iOS 18.2');
assert.equal(geoReport.dateTimeOriginal, '2026:12:24 18:42:15');
assert.equal(geoReport.lensModel, 'iPhone 15 Pro 24mm f/1.8');
assert.equal(geoReport.iso, 160);
assert.equal(geoReport.fNumber, 'f/1.8');
assert.equal(geoReport.exposureTime, '1/120s');
assert.ok(geoReport.gps, 'GPS must be parsed');
assert.ok(Math.abs(geoReport.gps.latitude - 41.037) < 0.0002, 'Latitude should match 41.0370');
assert.ok(Math.abs(geoReport.gps.longitude - 28.985) < 0.0002, 'Longitude should match 28.9850');
assert.equal(geoReport.gps.altitudeMeters, 74);
assert.equal(geoReport.gps.formatted, '41.0370° N, 28.9850° E');
assert.ok(geoReport.metadataBytes > 100, 'Metadata byte count should be positive');

// 3. Also test southern/western hemisphere coordinates
const swJpeg = injectExifIntoJpeg(baseJpeg, {
  ...sampleMeta,
  latitude: -33.8688,
  longitude: -70.6693,
});
const swReport = parseExifFromJpeg(swJpeg);
assert.ok(swReport.gps);
assert.equal(swReport.gps.latRef, 'S');
assert.equal(swReport.gps.lonRef, 'W');
assert.ok(Math.abs(swReport.gps.latitude - -33.8688) < 0.0002);
assert.ok(Math.abs(swReport.gps.longitude - -70.6693) < 0.0002);

// 4. Strip APP1 + APP13 + COM and verify 0 EXIF + valid JPEG preserved
const fakeApp13 = new Uint8Array([0xff, 0xed, 0x00, 0x06, 0x41, 0x42, 0x43, 0x44]);
const withApp13 = new Uint8Array(geoJpeg.length + fakeApp13.length);
withApp13.set(geoJpeg.subarray(0, 2), 0);
withApp13.set(fakeApp13, 2);
withApp13.set(geoJpeg.subarray(2), 2 + fakeApp13.length);
assert.equal(parseExifFromJpeg(withApp13).hasIptcApp13, true);

const scrubbed = stripJpegMetadata(withApp13);
const afterReport = parseExifFromJpeg(scrubbed);
assert.equal(afterReport.isJpeg, true);
assert.equal(afterReport.width, 1200);
assert.equal(afterReport.height, 900);
assert.equal(afterReport.hasExifApp1, false);
assert.equal(afterReport.hasIptcApp13, false);
assert.equal(afterReport.hasComment, false);
assert.equal(afterReport.gps, undefined);
assert.equal(afterReport.make, undefined);
assert.equal(afterReport.model, undefined);
assert.equal(afterReport.tagCount, 0);
assert.equal(afterReport.metadataBytes, 0);
assert.equal(afterReport.risk, 'clean');
assert.equal(scrubbed[0], 0xff);
assert.equal(scrubbed[1], 0xd8);
assert.equal(scrubbed[scrubbed.length - 2], 0xff);
assert.equal(scrubbed[scrubbed.length - 1], 0xd9);

// 5. Filename helper
assert.equal(buildCleanFilename('taksim_aksam_IMG_4821.jpg'), 'taksim_aksam_IMG_4821-temiz.jpg');

console.log('ALL EXIF ENGINE TESTS PASSED (5/5)');
