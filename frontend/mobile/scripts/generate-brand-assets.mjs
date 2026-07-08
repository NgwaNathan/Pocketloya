// Regenerates all brand raster assets (app icons, splash, favicons) from the
// single source glyph at assets/brand/glyph.svg. Run from frontend/mobile:
//   node scripts/generate-brand-assets.mjs
import sharp from "sharp";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const mobile = join(here, "..");
const web = join(mobile, "..", "web");

const GLYPH = readFileSync(join(mobile, "assets/brand/glyph.svg"));

// Midnight backdrop with a soft radial glow and a faint gold framing ring.
const BG_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="75%">
      <stop offset="0" stop-color="#15375a"/>
      <stop offset="0.55" stop-color="#0d2238"/>
      <stop offset="1" stop-color="#0A1929"/>
    </radialGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <circle cx="512" cy="512" r="372" fill="none" stroke="#D9B441" stroke-width="6" opacity="0.16"/>
</svg>`;

const renderGlyph = (px) =>
  sharp(GLYPH)
    .resize(px, px, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

const transparentCanvas = (size) =>
  sharp({
    create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  });

function pngToIco(png, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // image count
  const dir = Buffer.alloc(16);
  dir.writeUInt8(size >= 256 ? 0 : size, 0);
  dir.writeUInt8(size >= 256 ? 0 : size, 1);
  dir.writeUInt16LE(1, 4); // planes
  dir.writeUInt16LE(32, 6); // bpp
  dir.writeUInt32LE(png.length, 8);
  dir.writeUInt32LE(22, 12); // offset
  return Buffer.concat([header, dir, png]);
}

const out = (p, buf) => {
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, buf);
  console.log("✓", p.replace(join(mobile, ".."), "."));
};

const bg = await sharp(Buffer.from(BG_SVG)).resize(1024, 1024).png().toBuffer();

// Full-bleed icon (iOS masks its own corners): backdrop + centred glyph.
const glyph560 = await renderGlyph(560);
const icon1024 = await sharp(bg)
  .composite([{ input: glyph560, gravity: "centre" }])
  .png()
  .toBuffer();

// Android adaptive foreground + splash mark: glyph on transparency.
const adaptive1024 = await transparentCanvas(1024)
  .composite([{ input: glyph560, gravity: "centre" }])
  .png()
  .toBuffer();
const splash1024 = await transparentCanvas(1024)
  .composite([{ input: await renderGlyph(640), gravity: "centre" }])
  .png()
  .toBuffer();

// Mobile assets
out(join(mobile, "assets/icon.png"), icon1024);
out(join(mobile, "assets/adaptive-icon.png"), adaptive1024);
out(join(mobile, "assets/splash-icon.png"), splash1024);
out(join(mobile, "assets/favicon.png"), await sharp(icon1024).resize(64, 64).png().toBuffer());

// Web assets (Next.js metadata file conventions)
out(join(web, "src/app/icon.png"), await sharp(icon1024).resize(512, 512).png().toBuffer());
out(join(web, "src/app/apple-icon.png"), await sharp(icon1024).resize(180, 180).png().toBuffer());
const fav256 = await sharp(icon1024).resize(256, 256).png().toBuffer();
out(join(web, "src/app/favicon.ico"), pngToIco(fav256, 256));

console.log("Done.");
