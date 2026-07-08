/**
 * Generate app icon PNGs from the ScalesMark SVG.
 * Run: node scripts/generate-icons.js
 * Requires: sharp (npm install --save-dev sharp)
 */
const sharp = require('sharp');
const path = require('path');

const MIDNIGHT = '#0A1929';
const GOLD_GRADIENT_SVG = `
  <defs>
    <linearGradient id="scalesGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F1DBA0" />
      <stop offset="0.5" stop-color="#D9B441" />
      <stop offset="1" stop-color="#A18429" />
    </linearGradient>
  </defs>
`;

function scalesIcon(size, padding = 0.2) {
  const p = Math.round(size * padding);
  const inner = size - p * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${Math.round(size * 0.22)}" fill="${MIDNIGHT}" />
  <svg x="${p}" y="${p}" width="${inner}" height="${inner}" viewBox="0 0 100 100">
    ${GOLD_GRADIENT_SVG}
    <path d="M48 22 L52 22 L52 80 L48 80 Z" fill="url(#scalesGrad)" />
    <circle cx="50" cy="18" r="5" fill="url(#scalesGrad)" />
    <path d="M14 30 L86 30 L86 33 L14 33 Z" fill="url(#scalesGrad)" />
    <path d="M22 33 L22 48" stroke="#D9B441" stroke-width="1.5" />
    <path d="M78 33 L78 48" stroke="#D9B441" stroke-width="1.5" />
    <path d="M8 48 Q22 64 36 48 Z" fill="url(#scalesGrad)" />
    <path d="M64 48 Q78 64 92 48 Z" fill="url(#scalesGrad)" />
    <path d="M30 80 L70 80 L74 86 L26 86 Z" fill="url(#scalesGrad)" />
    <path d="M22 86 L78 86 L78 90 L22 90 Z" fill="url(#scalesGrad)" />
  </svg>
</svg>`;
}

function adaptiveIcon(size) {
  // Adaptive icons need the content in the "safe zone" (center 66%)
  const p = Math.round(size * 0.28);
  const inner = size - p * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${MIDNIGHT}" />
  <svg x="${p}" y="${p}" width="${inner}" height="${inner}" viewBox="0 0 100 100">
    ${GOLD_GRADIENT_SVG}
    <path d="M48 22 L52 22 L52 80 L48 80 Z" fill="url(#scalesGrad)" />
    <circle cx="50" cy="18" r="5" fill="url(#scalesGrad)" />
    <path d="M14 30 L86 30 L86 33 L14 33 Z" fill="url(#scalesGrad)" />
    <path d="M22 33 L22 48" stroke="#D9B441" stroke-width="1.5" />
    <path d="M78 33 L78 48" stroke="#D9B441" stroke-width="1.5" />
    <path d="M8 48 Q22 64 36 48 Z" fill="url(#scalesGrad)" />
    <path d="M64 48 Q78 64 92 48 Z" fill="url(#scalesGrad)" />
    <path d="M30 80 L70 80 L74 86 L26 86 Z" fill="url(#scalesGrad)" />
    <path d="M22 86 L78 86 L78 90 L22 90 Z" fill="url(#scalesGrad)" />
  </svg>
</svg>`;
}

function favicon(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${Math.round(size * 0.15)}" fill="${MIDNIGHT}" />
  <svg x="${Math.round(size * 0.12)}" y="${Math.round(size * 0.12)}" width="${Math.round(size * 0.76)}" height="${Math.round(size * 0.76)}" viewBox="0 0 100 100">
    ${GOLD_GRADIENT_SVG}
    <path d="M48 22 L52 22 L52 80 L48 80 Z" fill="url(#scalesGrad)" />
    <circle cx="50" cy="18" r="5" fill="url(#scalesGrad)" />
    <path d="M14 30 L86 30 L86 33 L14 33 Z" fill="url(#scalesGrad)" />
    <path d="M22 33 L22 48" stroke="#D9B441" stroke-width="1.5" />
    <path d="M78 33 L78 48" stroke="#D9B441" stroke-width="1.5" />
    <path d="M8 48 Q22 64 36 48 Z" fill="url(#scalesGrad)" />
    <path d="M64 48 Q78 64 92 48 Z" fill="url(#scalesGrad)" />
    <path d="M30 80 L70 80 L74 86 L26 86 Z" fill="url(#scalesGrad)" />
    <path d="M22 86 L78 86 L78 90 L22 90 Z" fill="url(#scalesGrad)" />
  </svg>
</svg>`;
}

function splashIcon(size) {
  // Splash icon: just the scales, no rounded rect background
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  ${GOLD_GRADIENT_SVG}
  <path d="M48 22 L52 22 L52 80 L48 80 Z" fill="url(#scalesGrad)" />
  <circle cx="50" cy="18" r="5" fill="url(#scalesGrad)" />
  <path d="M14 30 L86 30 L86 33 L14 33 Z" fill="url(#scalesGrad)" />
  <path d="M22 33 L22 48" stroke="#D9B441" stroke-width="1.5" />
  <path d="M78 33 L78 48" stroke="#D9B441" stroke-width="1.5" />
  <path d="M8 48 Q22 64 36 48 Z" fill="url(#scalesGrad)" />
  <path d="M64 48 Q78 64 92 48 Z" fill="url(#scalesGrad)" />
  <path d="M30 80 L70 80 L74 86 L26 86 Z" fill="url(#scalesGrad)" />
  <path d="M22 86 L78 86 L78 90 L22 90 Z" fill="url(#scalesGrad)" />
</svg>`;
}

async function generate() {
  const assetsDir = path.join(__dirname, '..', 'assets');

  const icons = [
    { name: 'icon.png', svg: scalesIcon(1024), size: 1024 },
    { name: 'adaptive-icon.png', svg: adaptiveIcon(1024), size: 1024 },
    { name: 'favicon.png', svg: favicon(48), size: 48 },
    { name: 'splash-icon.png', svg: splashIcon(200), size: 200 },
  ];

  for (const { name, svg, size } of icons) {
    const outPath = path.join(assetsDir, name);
    await sharp(Buffer.from(svg))
      .resize(size, size)
      .png()
      .toFile(outPath);
    console.log(`✓ ${name} (${size}x${size})`);
  }

  console.log('\nAll icons generated in assets/');
}

generate().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
