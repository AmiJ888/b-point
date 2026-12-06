// Генерирует все иконки и splash-экраны из векторного логотипа logo.svg.
// Запуск: node scripts/make-icons.mjs
import sharp from 'sharp';
import { mkdirSync, readFileSync } from 'node:fs';

const svg = readFileSync('logo.svg');
const BG = { r: 10, g: 10, b: 12, alpha: 1 }; // #0A0A0C — фон приложения
mkdirSync('public/icons', { recursive: true });

/** Растеризуем SVG в нужный размер (density — для чёткости). */
const render = (size) => sharp(svg, { density: Math.max(72, (size / 1024) * 72 * 2) }).resize(size, size).png().toBuffer();

/** Квадратная иконка без прозрачности (iOS сам скруглит углы). scale < 1 — с полями. */
async function icon(size, file, scale = 1) {
  const inner = Math.round(size * scale);
  await sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: await render(inner), gravity: 'center' }])
    .flatten({ background: BG })
    .png()
    .toFile(`public/icons/${file}`);
}

await sharp(await render(1024)).toFile('logo.png');
await icon(180, 'apple-touch-icon.png');
await icon(192, 'icon-192.png');
await icon(512, 'icon-512.png');
await icon(512, 'icon-maskable-512.png', 0.8); // запас под маску Android
await icon(64, 'favicon.png');

// Тёмные splash-экраны для iOS (портрет, частые размеры iPhone).
const splashes = [
  [1179, 2556], [1290, 2796], [1170, 2532], [1284, 2778],
  [1125, 2436], [1242, 2688], [828, 1792], [750, 1334], [1206, 2622], [1320, 2868],
];
for (const [w, h] of splashes) {
  await sharp({ create: { width: w, height: h, channels: 4, background: BG } })
    .composite([{ input: await render(Math.round(w * 0.42)), gravity: 'center' }])
    .flatten({ background: BG })
    .png({ compressionLevel: 9 })
    .toFile(`public/icons/splash-${w}x${h}.png`);
}
console.log('icons done');
