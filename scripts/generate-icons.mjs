import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const rootDir = path.resolve(import.meta.dirname, "..");
const iconsDir = path.join(rootDir, "extension", "icons");
const storeDir = path.join(rootDir, "store-assets");
fs.mkdirSync(iconsDir, { recursive: true });
fs.mkdirSync(storeDir, { recursive: true });

// Precompute CRC32 table for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", idat),
    makeChunk("IEND", Buffer.alloc(0))
  ]);
}

function roundedRectDist(px, py, cx, cy, halfW, halfH, r) {
  const dx = Math.abs(px - cx) - (halfW - r);
  const dy = Math.abs(py - cy) - (halfH - r);
  const ox = Math.max(dx, 0);
  const oy = Math.max(dy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(dx, dy), 0) - r;
}

function blendPixel(buf, idx, r, g, b, a) {
  if (a <= 0) return;
  const alpha = Math.min(1, Math.max(0, a));
  const inv = 1 - alpha;
  buf[idx] = Math.round(r * alpha + buf[idx] * inv);
  buf[idx + 1] = Math.round(g * alpha + buf[idx + 1] * inv);
  buf[idx + 2] = Math.round(b * alpha + buf[idx + 2] * inv);
  buf[idx + 3] = Math.min(255, Math.round(255 * alpha + buf[idx + 3] * inv));
}

function renderIcon(size) {
  const buf = Buffer.alloc(size * size * 4, 0);
  const s = size / 128;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = (x + 0.5) / s;
      const v = (y + 0.5) / s;
      const idx = (y * size + x) * 4;

      // Outer rounded square background
      const bgDist = roundedRectDist(u, v, 64, 64, 58, 58, 24);
      const bgCov = Math.min(1, Math.max(0, 0.5 - bgDist * s));
      if (bgCov > 0) {
        const t = (u + v) / 256;
        const r = Math.round(11 + t * 8);
        const g = Math.round(17 + t * 24);
        const b = Math.round(32 + t * 34);
        blendPixel(buf, idx, r, g, b, bgCov);

        // Emerald-to-cyan vault badge inner frame
        const innerDist = roundedRectDist(u, v, 64, 64, 46, 46, 18);
        const innerCov = Math.min(1, Math.max(0, 0.5 - innerDist * s));
        if (innerCov > 0) {
          const er = Math.round(16 + t * 14);
          const eg = Math.round(185 - t * 20);
          const eb = Math.round(129 + t * 100);
          blendPixel(buf, idx, er, eg, eb, innerCov * bgCov);
        }

        // Document card silhouette in center
        const docDist = roundedRectDist(u, v, 64, 64, 24, 29, 6);
        const docCov = Math.min(1, Math.max(0, 0.5 - docDist * s));
        if (docCov > 0) {
          blendPixel(buf, idx, 248, 250, 252, docCov * 0.95);
        }

        // Three crisp Markdown lines inside card
        const lines = [
          { y: 50, w: 15 },
          { y: 62, w: 15 },
          { y: 74, w: 10 }
        ];
        for (const line of lines) {
          const lDist = roundedRectDist(u, v, 64 - (15 - line.w), line.y, line.w, 3.2, 2);
          const lCov = Math.min(1, Math.max(0, 0.5 - lDist * s));
          if (lCov > 0) {
            blendPixel(buf, idx, 15, 23, 42, lCov * 0.9);
          }
        }
      }
    }
  }
  return encodePng(size, size, buf);
}

for (const size of [16, 32, 48, 128]) {
  const png = renderIcon(size);
  const outPath = path.join(iconsDir, `icon-${size}.png`);
  fs.writeFileSync(outPath, png);
  console.log(`Generated ${outPath} (${png.length} bytes)`);
}

const edgeLogoPng = renderIcon(300);
const edgeLogoPath = path.join(storeDir, "edge-logo-300x300.png");
fs.writeFileSync(edgeLogoPath, edgeLogoPng);
console.log(`Generated ${edgeLogoPath} (${edgeLogoPng.length} bytes)`);
