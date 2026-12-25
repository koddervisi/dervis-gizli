export type PrivacyRisk = 'high' | 'medium' | 'clean';

export interface GpsCoordinates {
  latitude: number;
  longitude: number;
  latRef: 'N' | 'S';
  lonRef: 'E' | 'W';
  altitudeMeters?: number;
  formatted: string;
}

export interface ExifReport {
  isJpeg: boolean;
  width?: number;
  height?: number;
  make?: string;
  model?: string;
  software?: string;
  dateTimeOriginal?: string;
  lensModel?: string;
  exposureTime?: string;
  fNumber?: string;
  iso?: number;
  orientation?: number;
  gps?: GpsCoordinates;
  hasExifApp1: boolean;
  hasIptcApp13: boolean;
  hasComment: boolean;
  metadataBytes: number;
  tagCount: number;
  risk: PrivacyRisk;
}

export interface SyntheticExifInput {
  make: string;
  model: string;
  software: string;
  dateTimeOriginal: string;
  lensModel?: string;
  latitude: number;
  longitude: number;
  altitudeMeters?: number;
  iso?: number;
  fNumber?: number;
  exposureSeconds?: number;
}

const ASCII_DECODER = new TextDecoder('latin1');

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  if (offset < 0 || offset + length > bytes.length) return '';
  let end = offset + length;
  while (end > offset && bytes[end - 1] === 0) end--;
  return ASCII_DECODER.decode(bytes.subarray(offset, end)).trim();
}

function readRational(view: DataView, offset: number, le: boolean): number | undefined {
  if (offset < 0 || offset + 8 > view.byteLength) return undefined;
  const num = view.getUint32(offset, le);
  const den = view.getUint32(offset + 4, le);
  if (den === 0) return undefined;
  return num / den;
}

function readTagString(
  bytes: Uint8Array,
  view: DataView,
  tiffStart: number,
  entryOffset: number,
  count: number,
  le: boolean,
): string {
  if (count <= 0) return '';
  const dataOffset = count <= 4 ? entryOffset + 8 : tiffStart + view.getUint32(entryOffset + 8, le);
  return readAscii(bytes, dataOffset, count);
}

function readTagShort(view: DataView, entryOffset: number, le: boolean): number {
  return view.getUint16(entryOffset + 8, le);
}

function readTagRational(
  view: DataView,
  tiffStart: number,
  entryOffset: number,
  le: boolean,
): number | undefined {
  const valOffset = tiffStart + view.getUint32(entryOffset + 8, le);
  return readRational(view, valOffset, le);
}

function readDmsTriplet(
  view: DataView,
  tiffStart: number,
  entryOffset: number,
  le: boolean,
): number | undefined {
  const valOffset = tiffStart + view.getUint32(entryOffset + 8, le);
  const d = readRational(view, valOffset, le);
  const m = readRational(view, valOffset + 8, le);
  const s = readRational(view, valOffset + 16, le);
  if (d === undefined || m === undefined || s === undefined) return undefined;
  return d + m / 60 + s / 3600;
}

export function formatGpsCoords(lat: number, lon: number): string {
  const latRef = lat >= 0 ? 'N' : 'S';
  const lonRef = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${latRef}, ${Math.abs(lon).toFixed(4)}° ${lonRef}`;
}

function formatExposure(sec: number): string {
  if (sec <= 0) return '';
  if (sec >= 1) return `${sec.toFixed(1)}s`;
  return `1/${Math.round(1 / sec)}s`;
}

export function parseExifFromJpeg(bytes: Uint8Array): ExifReport {
  const empty: ExifReport = {
    isJpeg: false,
    hasExifApp1: false,
    hasIptcApp13: false,
    hasComment: false,
    metadataBytes: 0,
    tagCount: 0,
    risk: 'clean',
  };

  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return empty;
  }

  const report: ExifReport = { ...empty, isJpeg: true };
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 2;

  while (pos + 4 <= bytes.length) {
    if (bytes[pos] !== 0xff) break;
    while (pos < bytes.length && bytes[pos] === 0xff) pos++;
    if (pos >= bytes.length) break;
    const marker = bytes[pos++];

    if (marker === 0xd9 || marker === 0xda) break; // EOI or SOS
    if (marker >= 0xd0 && marker <= 0xd7) continue; // RSTn (no length)
    if (pos + 2 > bytes.length) break;

    const segLen = view.getUint16(pos, false);
    if (segLen < 2 || pos + segLen > bytes.length) break;
    const payloadStart = pos + 2;
    const payloadLen = segLen - 2;

    // SOF0 / SOF1 / SOF2 frame dimensions
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if (payloadLen >= 5) {
        report.height = view.getUint16(payloadStart + 1, false);
        report.width = view.getUint16(payloadStart + 3, false);
      }
    } else if (marker === 0xe1) {
      // APP1 (EXIF or XMP)
      report.hasExifApp1 = true;
      report.metadataBytes += segLen + 2;
      if (
        payloadLen >= 14 &&
        bytes[payloadStart] === 0x45 &&
        bytes[payloadStart + 1] === 0x78 &&
        bytes[payloadStart + 2] === 0x69 &&
        bytes[payloadStart + 3] === 0x66 &&
        bytes[payloadStart + 4] === 0x00 &&
        bytes[payloadStart + 5] === 0x00
      ) {
        parseTiffBlock(bytes, view, payloadStart + 6, payloadStart + payloadLen, report);
      }
    } else if (marker === 0xed) {
      // APP13 (IPTC / Photoshop)
      report.hasIptcApp13 = true;
      report.metadataBytes += segLen + 2;
    } else if (marker === 0xec || marker === 0xfe) {
      // APP12 or COM
      report.hasComment = true;
      report.metadataBytes += segLen + 2;
    }

    pos += segLen;
  }

  let tags = 0;
  if (report.make) tags++;
  if (report.model) tags++;
  if (report.software) tags++;
  if (report.dateTimeOriginal) tags++;
  if (report.lensModel) tags++;
  if (report.exposureTime) tags++;
  if (report.fNumber) tags++;
  if (report.iso !== undefined) tags++;
  if (report.gps) {
    tags += 2;
    if (report.gps.altitudeMeters !== undefined) tags++;
  }
  if (tags === 0 && (report.hasExifApp1 || report.hasIptcApp13 || report.hasComment)) {
    tags = 1;
  }
  report.tagCount = tags;

  if (report.gps) {
    report.risk = 'high';
  } else if (report.tagCount > 0 || report.hasExifApp1 || report.hasIptcApp13 || report.hasComment) {
    report.risk = 'medium';
  } else {
    report.risk = 'clean';
  }

  return report;
}

function parseTiffBlock(
  bytes: Uint8Array,
  view: DataView,
  tiffStart: number,
  tiffEnd: number,
  report: ExifReport,
) {
  if (tiffStart + 8 > tiffEnd) return;
  const bo = view.getUint16(tiffStart, false);
  const le = bo === 0x4949; // 'II'
  if (!le && bo !== 0x4d4d) return; // 'MM'
  if (view.getUint16(tiffStart + 2, le) !== 42) return;

  const ifd0Rel = view.getUint32(tiffStart + 4, le);
  const ifd0Offset = tiffStart + ifd0Rel;
  let exifSubRel: number | undefined;
  let gpsSubRel: number | undefined;

  if (ifd0Offset + 2 <= tiffEnd) {
    const count = view.getUint16(ifd0Offset, le);
    for (let i = 0; i < count; i++) {
      const entry = ifd0Offset + 2 + i * 12;
      if (entry + 12 > tiffEnd) break;
      const tag = view.getUint16(entry, le);
      const valCount = view.getUint32(entry + 4, le);
      if (tag === 0x010f) report.make = readTagString(bytes, view, tiffStart, entry, valCount, le);
      else if (tag === 0x0110) report.model = readTagString(bytes, view, tiffStart, entry, valCount, le);
      else if (tag === 0x0131) report.software = readTagString(bytes, view, tiffStart, entry, valCount, le);
      else if (tag === 0x0132 && !report.dateTimeOriginal) {
        report.dateTimeOriginal = readTagString(bytes, view, tiffStart, entry, valCount, le);
      } else if (tag === 0x0112) report.orientation = readTagShort(view, entry, le);
      else if (tag === 0x8769) exifSubRel = view.getUint32(entry + 8, le);
      else if (tag === 0x8825) gpsSubRel = view.getUint32(entry + 8, le);
    }
  }

  if (exifSubRel !== undefined) {
    const subOff = tiffStart + exifSubRel;
    if (subOff + 2 <= tiffEnd) {
      const count = view.getUint16(subOff, le);
      for (let i = 0; i < count; i++) {
        const entry = subOff + 2 + i * 12;
        if (entry + 12 > tiffEnd) break;
        const tag = view.getUint16(entry, le);
        const valCount = view.getUint32(entry + 4, le);
        if (tag === 0x9003) report.dateTimeOriginal = readTagString(bytes, view, tiffStart, entry, valCount, le);
        else if (tag === 0xa434) report.lensModel = readTagString(bytes, view, tiffStart, entry, valCount, le);
        else if (tag === 0x829a) {
          const sec = readTagRational(view, tiffStart, entry, le);
          if (sec !== undefined) report.exposureTime = formatExposure(sec);
        } else if (tag === 0x829d) {
          const fn = readTagRational(view, tiffStart, entry, le);
          if (fn !== undefined) report.fNumber = `f/${fn.toFixed(1)}`;
        } else if (tag === 0x8827) {
          report.iso = readTagShort(view, entry, le);
        }
      }
    }
  }

  if (gpsSubRel !== undefined) {
    const gpsOff = tiffStart + gpsSubRel;
    if (gpsOff + 2 <= tiffEnd) {
      let latRef: 'N' | 'S' = 'N';
      let lonRef: 'E' | 'W' = 'E';
      let latAbs: number | undefined;
      let lonAbs: number | undefined;
      let altAbs: number | undefined;
      let altBelow = false;

      const count = view.getUint16(gpsOff, le);
      for (let i = 0; i < count; i++) {
        const entry = gpsOff + 2 + i * 12;
        if (entry + 12 > tiffEnd) break;
        const tag = view.getUint16(entry, le);
        const valCount = view.getUint32(entry + 4, le);
        if (tag === 0x0001) {
          const s = readTagString(bytes, view, tiffStart, entry, valCount, le);
          if (s.startsWith('S')) latRef = 'S';
        } else if (tag === 0x0002) {
          latAbs = readDmsTriplet(view, tiffStart, entry, le);
        } else if (tag === 0x0003) {
          const s = readTagString(bytes, view, tiffStart, entry, valCount, le);
          if (s.startsWith('W')) lonRef = 'W';
        } else if (tag === 0x0004) {
          lonAbs = readDmsTriplet(view, tiffStart, entry, le);
        } else if (tag === 0x0005) {
          altBelow = bytes[entry + 8] === 1;
        } else if (tag === 0x0006) {
          altAbs = readTagRational(view, tiffStart, entry, le);
        }
      }

      if (latAbs !== undefined && lonAbs !== undefined) {
        const latitude = latRef === 'S' ? -latAbs : latAbs;
        const longitude = lonRef === 'W' ? -lonAbs : lonAbs;
        report.gps = {
          latitude,
          longitude,
          latRef,
          lonRef,
          altitudeMeters: altAbs !== undefined ? Math.round(altBelow ? -altAbs : altAbs) : undefined,
          formatted: formatGpsCoords(latitude, longitude),
        };
      }
    }
  }
}

/**
 * Lossless pure-binary JPEG metadata scrubber.
 * Strips all APP1 (EXIF/XMP), APP12, APP13 (IPTC/Photoshop), and COM segments.
 */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    throw new Error('Not a valid JPEG binary (missing SOI 0xFFD8)');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks: Uint8Array[] = [bytes.subarray(0, 2)]; // SOI
  let pos = 2;

  while (pos + 2 <= bytes.length) {
    if (bytes[pos] !== 0xff) {
      chunks.push(bytes.subarray(pos));
      break;
    }
    const segStart = pos;
    while (pos < bytes.length && bytes[pos] === 0xff) pos++;
    if (pos >= bytes.length) break;
    const marker = bytes[pos++];

    // SOS (0xDA) or EOI (0xD9): copy remainder of file verbatim
    if (marker === 0xda || marker === 0xd9) {
      chunks.push(bytes.subarray(segStart));
      break;
    }
    if (marker >= 0xd0 && marker <= 0xd7) {
      chunks.push(bytes.subarray(segStart, pos));
      continue;
    }
    if (pos + 2 > bytes.length) {
      chunks.push(bytes.subarray(segStart));
      break;
    }
    const segLen = view.getUint16(pos, false);
    const segEnd = pos + segLen;
    if (segLen < 2 || segEnd > bytes.length) {
      chunks.push(bytes.subarray(segStart));
      break;
    }

    const isMetadataSegment =
      marker === 0xe1 || // APP1 (EXIF / XMP)
      marker === 0xec || // APP12 (Ducky / Info)
      marker === 0xed || // APP13 (IPTC / Photoshop)
      marker === 0xfe;   // COM (Comments)

    if (!isMetadataSegment) {
      chunks.push(bytes.subarray(segStart, segEnd));
    }
    pos = segEnd;
  }

  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(totalLen);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function encodeAsciiNull(str: string): Uint8Array {
  const out = new Uint8Array(str.length + 1);
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i) & 0x7f;
  }
  out[str.length] = 0;
  return out;
}

function decimalToDmsRationals(degAbs: number): [number, number, number, number, number, number] {
  const d = Math.floor(degAbs);
  const mFloat = (degAbs - d) * 60;
  const m = Math.floor(mFloat);
  const sScaled = Math.round((mFloat - m) * 60 * 10000);
  return [d, 1, m, 1, sScaled, 10000];
}

interface IfdEntrySpec {
  tag: number;
  type: number; // 1=BYTE, 2=ASCII, 3=SHORT, 4=LONG, 5=RATIONAL
  count: number;
  inlineValue?: number;
  extraBytes?: Uint8Array;
}

function encodeRationalsLe(pairs: number[]): Uint8Array {
  const buf = new Uint8Array(pairs.length * 4);
  const v = new DataView(buf.buffer);
  for (let i = 0; i < pairs.length; i++) {
    v.setUint32(i * 4, pairs[i], true);
  }
  return buf;
}

/**
 * Builds a spec-compliant JPEG APP1 (0xFFE1) EXIF segment (little-endian TIFF)
 * containing IFD0 + Exif Sub-IFD + GPS Sub-IFD.
 */
export function buildExifApp1Segment(meta: SyntheticExifInput): Uint8Array {
  const asciiEntry = (tag: number, str: string): IfdEntrySpec => {
    const raw = encodeAsciiNull(str);
    if (raw.length <= 4) {
      let val = 0;
      for (let i = 0; i < raw.length; i++) val |= raw[i] << (i * 8);
      return { tag, type: 2, count: raw.length, inlineValue: val };
    }
    return { tag, type: 2, count: raw.length, extraBytes: raw };
  };

  const exifEntries: IfdEntrySpec[] = [
    asciiEntry(0x9003, meta.dateTimeOriginal),
  ];
  if (meta.exposureSeconds !== undefined) {
    const den = Math.max(1, Math.round(1 / meta.exposureSeconds));
    exifEntries.push({ tag: 0x829a, type: 5, count: 1, extraBytes: encodeRationalsLe([1, den]) });
  }
  if (meta.fNumber !== undefined) {
    exifEntries.push({
      tag: 0x829d,
      type: 5,
      count: 1,
      extraBytes: encodeRationalsLe([Math.round(meta.fNumber * 10), 10]),
    });
  }
  if (meta.iso !== undefined) {
    exifEntries.push({ tag: 0x8827, type: 3, count: 1, inlineValue: meta.iso });
  }
  if (meta.lensModel) {
    exifEntries.push(asciiEntry(0xa434, meta.lensModel));
  }
  exifEntries.sort((a, b) => a.tag - b.tag);

  const latRef = meta.latitude >= 0 ? 'N' : 'S';
  const lonRef = meta.longitude >= 0 ? 'E' : 'W';
  const gpsEntries: IfdEntrySpec[] = [
    asciiEntry(0x0001, latRef),
    {
      tag: 0x0002,
      type: 5,
      count: 3,
      extraBytes: encodeRationalsLe(decimalToDmsRationals(Math.abs(meta.latitude))),
    },
    asciiEntry(0x0003, lonRef),
    {
      tag: 0x0004,
      type: 5,
      count: 3,
      extraBytes: encodeRationalsLe(decimalToDmsRationals(Math.abs(meta.longitude))),
    },
  ];
  if (meta.altitudeMeters !== undefined) {
    gpsEntries.push({ tag: 0x0005, type: 1, count: 1, inlineValue: meta.altitudeMeters < 0 ? 1 : 0 });
    gpsEntries.push({
      tag: 0x0006,
      type: 5,
      count: 1,
      extraBytes: encodeRationalsLe([Math.round(Math.abs(meta.altitudeMeters) * 10), 10]),
    });
  }
  gpsEntries.sort((a, b) => a.tag - b.tag);

  // Placeholders for ExifIFDPointer (0x8769) and GPSInfoIFDPointer (0x8825)
  const ifd0Entries: IfdEntrySpec[] = [
    asciiEntry(0x010f, meta.make),
    asciiEntry(0x0110, meta.model),
    { tag: 0x0112, type: 3, count: 1, inlineValue: 1 },
    asciiEntry(0x0131, meta.software),
    asciiEntry(0x0132, meta.dateTimeOriginal),
    { tag: 0x8769, type: 4, count: 1, inlineValue: 0 },
    { tag: 0x8825, type: 4, count: 1, inlineValue: 0 },
  ];
  ifd0Entries.sort((a, b) => a.tag - b.tag);

  const ifdSize = (entries: IfdEntrySpec[]) => 2 + entries.length * 12 + 4;
  const extraSize = (entries: IfdEntrySpec[]) =>
    entries.reduce((sum, e) => sum + (e.extraBytes ? e.extraBytes.length + (e.extraBytes.length % 2) : 0), 0);

  const tiffHeaderSize = 8;
  const ifd0Offset = tiffHeaderSize;
  const ifd0DataOffset = ifd0Offset + ifdSize(ifd0Entries);
  const exifOffset = ifd0DataOffset + extraSize(ifd0Entries);
  const exifDataOffset = exifOffset + ifdSize(exifEntries);
  const gpsOffset = exifDataOffset + extraSize(exifEntries);
  const gpsDataOffset = gpsOffset + ifdSize(gpsEntries);
  const tiffTotalSize = gpsDataOffset + extraSize(gpsEntries);

  // Patch pointer values in IFD0
  for (const e of ifd0Entries) {
    if (e.tag === 0x8769) e.inlineValue = exifOffset;
    if (e.tag === 0x8825) e.inlineValue = gpsOffset;
  }

  const tiff = new Uint8Array(tiffTotalSize);
  const tv = new DataView(tiff.buffer);
  tiff[0] = 0x49; // 'I'
  tiff[1] = 0x49; // 'I'
  tv.setUint16(2, 42, true);
  tv.setUint32(4, ifd0Offset, true);

  const writeIfd = (entries: IfdEntrySpec[], tableOff: number, dataOffStart: number) => {
    tv.setUint16(tableOff, entries.length, true);
    let dataCur = dataOffStart;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const off = tableOff + 2 + i * 12;
      tv.setUint16(off, e.tag, true);
      tv.setUint16(off + 2, e.type, true);
      tv.setUint32(off + 4, e.count, true);
      if (e.extraBytes) {
        tv.setUint32(off + 8, dataCur, true);
        tiff.set(e.extraBytes, dataCur);
        dataCur += e.extraBytes.length + (e.extraBytes.length % 2);
      } else {
        tv.setUint32(off + 8, e.inlineValue ?? 0, true);
      }
    }
    tv.setUint32(tableOff + 2 + entries.length * 12, 0, true); // next IFD = 0
  };

  writeIfd(ifd0Entries, ifd0Offset, ifd0DataOffset);
  writeIfd(exifEntries, exifOffset, exifDataOffset);
  writeIfd(gpsEntries, gpsOffset, gpsDataOffset);

  // Wrap in JPEG APP1 segment: FF E1 [len_hi len_lo] "Exif\0\0" [tiff...]
  const segLen = 2 + 6 + tiff.length;
  const app1 = new Uint8Array(2 + segLen);
  const av = new DataView(app1.buffer);
  app1[0] = 0xff;
  app1[1] = 0xe1;
  av.setUint16(2, segLen, false);
  app1.set([0x45, 0x78, 0x69, 0x66, 0x00, 0x00], 4);
  app1.set(tiff, 10);
  return app1;
}

/**
 * Injects a synthetic EXIF APP1 segment directly after SOI (0xFFD8) of a clean JPEG.
 */
export function injectExifIntoJpeg(cleanJpeg: Uint8Array, meta: SyntheticExifInput): Uint8Array {
  if (cleanJpeg.length < 4 || cleanJpeg[0] !== 0xff || cleanJpeg[1] !== 0xd8) {
    throw new Error('Cannot inject EXIF into non-JPEG binary');
  }
  const stripped = stripJpegMetadata(cleanJpeg);
  const app1 = buildExifApp1Segment(meta);
  const out = new Uint8Array(2 + app1.length + (stripped.length - 2));
  out[0] = 0xff;
  out[1] = 0xd8;
  out.set(app1, 2);
  out.set(stripped.subarray(2), 2 + app1.length);
  return out;
}

export function buildCleanFilename(originalName: string): string {
  const dot = originalName.lastIndexOf('.');
  const stem = dot > 0 ? originalName.slice(0, dot) : originalName;
  const safeStem = stem.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'photo';
  return `${safeStem}-temiz.jpg`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
