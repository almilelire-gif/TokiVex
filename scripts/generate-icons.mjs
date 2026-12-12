/**
 * Genera todos los activos de marca de TokiVex a partir del icono original
 * (assets/brand/tokivex-icon-source.png, 1024x1024).
 *
 * Estrategia: en lugar de recortar el PNG (que trae el fondo oscuro y las
 * esquinas redondeadas "horneadas"), se extrae SOLO el glifo blanco como
 * máscara de opacidad y se recompone sobre fondos generados aquí. Así cada
 * tamaño queda nítido y los iconos "maskable" respetan la zona segura.
 *
 * Uso: npm run icons
 */
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC = path.join(ROOT, "assets/brand/tokivex-icon-source.png");
const PUBLIC = path.join(ROOT, "public");
const ICONS = path.join(PUBLIC, "icons");
const APP = path.join(ROOT, "src/app");

// Colores muestreados del icono original.
const NAVY_TOP = "#14284f";
const NAVY_BOTTOM = "#0c1730";
const INK = "#0b0d12";

// Caja del glifo en el original: x 328–695, y 313–700 → cuadrado de 400 px centrado.
const GLYPH_BOX = { left: 312, top: 307, width: 400, height: 400 };

async function glyphMask() {
  // Luminancia → opacidad: el azul marino (~35) pasa a 0 y el blanco a 255.
  const { data, info } = await sharp(SRC)
    .extract(GLYPH_BOX)
    .greyscale()
    .linear(255 / 190, (-60 * 255) / 190)
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

async function glyph(size, color = "#ffffff") {
  const mask = await glyphMask();
  const base = sharp({
    create: { width: mask.width, height: mask.height, channels: 3, background: color },
  });
  const rgba = await base
    .joinChannel(mask.data, { raw: { width: mask.width, height: mask.height, channels: 1 } })
    .png()
    .toBuffer();
  return sharp(rgba).resize(size, size, { kernel: "lanczos3" }).png().toBuffer();
}

function backgroundSvg(size, { radius = 0 } = {}) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${NAVY_TOP}"/><stop offset="1" stop-color="${NAVY_BOTTOM}"/>
  </linearGradient></defs>
  <rect width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="url(#g)"/>
</svg>`);
}

/** Icono compuesto: fondo azul + glifo centrado ocupando `scale` del lienzo. */
async function icon(size, { scale, radius = 0, dy = 0 }) {
  const g = Math.round(size * scale);
  const offset = Math.round((size - g) / 2);
  return sharp(backgroundSvg(size, { radius }))
    .composite([{ input: await glyph(g), left: offset, top: offset + Math.round(dy * size) }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** ICO con PNGs embebidos (formato admitido por todos los navegadores modernos). */
function toIco(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  const entries = [];
  let offset = 6 + 16 * pngs.length;
  for (const { size, buf } of pngs) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt8(0, 2);
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(buf.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += buf.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.buf)]);
}

async function main() {
  await mkdir(ICONS, { recursive: true });
  await mkdir(path.join(PUBLIC, "brand"), { recursive: true });

  // "any": cuadrado redondeado (≈22 % de radio, como el original), esquinas transparentes.
  for (const size of [192, 256, 384, 512]) {
    await writeFile(
      path.join(ICONS, `icon-${size}.png`),
      await icon(size, { scale: 0.62, radius: Math.round(size * 0.22) }),
    );
  }
  // "maskable": fondo a sangre, glifo dentro de la zona segura (círculo del 80 %).
  for (const size of [192, 512]) {
    await writeFile(path.join(ICONS, `maskable-${size}.png`), await icon(size, { scale: 0.5 }));
  }
  // iOS aplica su propia máscara: fondo a sangre.
  const apple = await icon(180, { scale: 0.6 });
  await writeFile(path.join(ICONS, "apple-touch-icon.png"), apple);
  await writeFile(path.join(APP, "apple-icon.png"), apple);

  // Favicons.
  const fav = [];
  for (const size of [16, 32, 48]) {
    fav.push({ size, buf: await icon(size, { scale: 0.74, radius: Math.round(size * 0.22) }) });
  }
  await writeFile(path.join(APP, "favicon.ico"), toIco(fav));
  await writeFile(path.join(APP, "icon.png"), await icon(512, { scale: 0.62, radius: 112 }));

  // Glifo suelto (blanco, fondo transparente) para el logotipo de la interfaz.
  await writeFile(path.join(PUBLIC, "brand/glyph-white.png"), await glyph(256));
  await writeFile(path.join(PUBLIC, "brand/logo-mark.png"), await icon(256, { scale: 0.62, radius: 56 }));

  // Imagen Open Graph 1200x630.
  const og = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs><radialGradient id="r" cx="0.3" cy="0.5" r="0.9">
    <stop offset="0" stop-color="${NAVY_TOP}"/><stop offset="1" stop-color="${INK}"/></radialGradient></defs>
  <rect width="1200" height="630" fill="url(#r)"/>
  <text x="560" y="335" font-family="Helvetica, Arial, sans-serif" font-size="128" font-weight="800" fill="#fff">TokiVex</text>
  <text x="565" y="410" font-family="Helvetica, Arial, sans-serif" font-size="40" fill="#b9c4dc">Tu anime, en cualquier pantalla</text>
</svg>`);
  await writeFile(
    path.join(APP, "opengraph-image.png"),
    await sharp(og)
      .composite([{ input: await icon(360, { scale: 0.62, radius: 80 }), left: 150, top: 135 }])
      .png()
      .toBuffer(),
  );

  console.log("Iconos de TokiVex generados en public/icons, public/brand y src/app.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
