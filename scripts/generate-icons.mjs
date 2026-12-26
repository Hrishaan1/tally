import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
const iconsDir = fileURLToPath(new URL('../public/icons/', import.meta.url));
mkdirSync(iconsDir, { recursive: true });

const trophy = [
  '..########..',
  '.##########.',
  '##.######.##',
  '##.######.##',
  '##.######.##',
  '.##########.',
  '..########..',
  '...######...',
  '....####....',
  '.....##.....',
  '....####....',
  '..########..',
];

const trophyRects = trophy
  .flatMap((row, y) =>
    [...row].map((cell, x) =>
      cell === '#' ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : '',
    ),
  )
  .join('');

const device = (scale = 1) => `
  <g transform="translate(32 32) scale(${scale}) translate(-32 -32)">
    <rect x="6.5" y="4.5" width="51" height="55" rx="5" fill="#33452f" stroke="#070c08" stroke-width="2.5"/>
    <rect x="10" y="7.5" width="44" height="2" fill="#4a6142"/>
    <rect x="10" y="56.5" width="44" height="2" fill="#22301f"/>
    <g fill="#ccd8b8">
      <rect x="18" y="10" width="2" height="5.5"/>
      <rect x="21.2" y="10" width="2" height="5.5"/>
      <rect x="24.4" y="10" width="2" height="5.5"/>
      <rect x="27.6" y="10" width="2" height="5.5"/>
      <rect x="16.8" y="11.4" width="15" height="2" transform="rotate(-22 24.3 12.4)"/>
    </g>
    <g fill="#101a12">
      <rect x="43.5" y="10" width="1.6" height="5.5" rx="0.8"/>
      <rect x="46.4" y="10" width="1.6" height="5.5" rx="0.8"/>
      <rect x="49.3" y="10" width="1.6" height="5.5" rx="0.8"/>
      <rect x="52.2" y="10" width="1.6" height="5.5" rx="0.8"/>
    </g>
    <rect x="9.5" y="19.5" width="45" height="27" rx="2" fill="#152216" stroke="#070c08" stroke-width="1.5"/>
    <rect x="12.5" y="22" width="39" height="21.5" fill="#b9c8a1"/>
    <g transform="translate(25.25 23.5) scale(1.46)" fill="#152216">${trophyRects}</g>
    <g fill="#b9c8a1" stroke="#070c08" stroke-width="1.2">
      <rect x="14.5" y="50" width="16" height="5.5" rx="1.2"/>
      <rect x="19.75" y="44.75" width="5.5" height="16" rx="1.2"/>
    </g>
    <rect x="21.2" y="49.7" width="2.6" height="2.6" fill="#33452f"/>
    <g stroke="#070c08" stroke-width="1.4">
      <circle cx="42" cy="53.5" r="3.7" fill="#dfe5cb"/>
      <circle cx="49.8" cy="47.2" r="3.7" fill="#dfe5cb"/>
    </g>
  </g>`;

const iconSvg = (maskable = false) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 64 64" shape-rendering="crispEdges">
  <rect width="64" height="64" fill="#0e160f"/>
  ${device(maskable ? 0.82 : 1)}
</svg>`;

const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" shape-rendering="crispEdges">
  <rect width="64" height="64" rx="10" fill="#0e160f"/>
  ${device(1)}
</svg>\n`;

writeFileSync(`${publicDir}favicon.svg`, faviconSvg);

const jobs = [
  ['icon-512.png', false, 512],
  ['icon-192.png', false, 192],
  ['icon-maskable-512.png', true, 512],
  ['apple-touch-icon.png', false, 180],
];

for (const [filename, maskable, size] of jobs) {
  await sharp(Buffer.from(iconSvg(maskable)))
    .resize(size, size)
    .png()
    .toFile(`${iconsDir}${filename}`);
}
