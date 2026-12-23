// One-off: renders PNG icons + og image from public/favicon.svg. Needs `npm i --no-save sharp`.
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const svg = readFileSync('public/favicon.svg', 'utf8').replace('rx="32"', 'rx="0"'); // full-bleed for maskable
for (const [name, size] of [['apple-touch-icon', 180], ['pwa-192x192', 192], ['pwa-512x512', 512]])
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(`public/${name}.png`);

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <rect width="1200" height="630" fill="#FAF6F0"/>
  <g transform="translate(90,150) scale(2.6)">${svg.replace(/<\/?svg[^>]*>/g, '').replace('<rect width="128" height="128" rx="0" fill="#FAF6F0" />', '')}</g>
  <text x="520" y="290" font-family="Helvetica, Arial, sans-serif" font-weight="800" font-size="104" fill="#2B2623">Two-Gether</text>
  <text x="522" y="360" font-family="Helvetica, Arial, sans-serif" font-weight="600" font-size="38" fill="#D9826C">Co-op Year-End Review</text>
  <text x="522" y="410" font-family="Helvetica, Arial, sans-serif" font-weight="600" font-size="38" fill="#8FA998">&amp; 2027 Vision Board</text>
</svg>`;
await sharp(Buffer.from(og)).png().toFile('public/og-image.png');
