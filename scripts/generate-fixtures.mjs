/** Genera las portadas y banners SVG de las series ficticias (public/fixtures). */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "public/fixtures");

// Lectura mínima del archivo TS (sin compilador): se extraen id, title y color.
const src = await (await import("node:fs/promises")).readFile(path.join(ROOT, "src/lib/catalog/fixtures-data.ts"), "utf8");
const seeds = [...src.matchAll(/id: (\d+), title: "([^"]+)", native: "([^"]+)".*?color: "(#[0-9a-f]{6})"/g)].map((m) => ({
  id: m[1], title: m[2], native: m[3], color: m[4],
}));

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function wrap(text, max) {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > max) { lines.push(line.trim()); line = w; } else line += " " + w;
  }
  lines.push(line.trim());
  return lines;
}

await mkdir(OUT, { recursive: true });
for (const s of seeds) {
  const lines = wrap(s.title, 14);
  const cover = `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="650" viewBox="0 0 460 650">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${s.color}"/><stop offset="1" stop-color="#0b0d12"/></linearGradient></defs>
<rect width="460" height="650" fill="url(#g)"/>
<circle cx="350" cy="170" r="120" fill="#ffffff" opacity="0.10"/><circle cx="90" cy="420" r="180" fill="#000" opacity="0.18"/>
<text x="32" y="90" font-family="sans-serif" font-size="34" fill="#fff" opacity="0.55">${esc(s.native)}</text>
${lines.map((l, i) => `<text x="32" y="${520 - (lines.length - 1 - i) * 52}" font-family="sans-serif" font-weight="800" font-size="46" fill="#fff">${esc(l)}</text>`).join("\n")}
<text x="32" y="600" font-family="sans-serif" font-size="22" fill="#fff" opacity="0.7">SERIE FICTICIA · DEMO</text>
</svg>`;
  const banner = `<svg xmlns="http://www.w3.org/2000/svg" width="1900" height="500" viewBox="0 0 1900 500">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0.4"><stop offset="0" stop-color="#0b0d12"/><stop offset="0.55" stop-color="${s.color}"/><stop offset="1" stop-color="#0b0d12"/></linearGradient></defs>
<rect width="1900" height="500" fill="url(#g)"/>
<circle cx="1400" cy="120" r="260" fill="#fff" opacity="0.08"/><circle cx="1100" cy="480" r="200" fill="#fff" opacity="0.06"/>
<text x="1850" y="460" text-anchor="end" font-family="sans-serif" font-size="120" font-weight="800" fill="#fff" opacity="0.10">${esc(s.native)}</text>
</svg>`;
  await writeFile(path.join(OUT, `cover-${s.id}.svg`), cover);
  await writeFile(path.join(OUT, `banner-${s.id}.svg`), banner);
}
console.log(`Generadas ${seeds.length} portadas en ${pathToFileURL(OUT).pathname}`);
