// Генерирует иконки приложения из logo.png (лежит в корне проекта).
// Запуск: node scripts/make-icons.mjs
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const SRC = 'logo.png';
const BG = { r: 10, g: 10, b: 12, alpha: 1 }; // #0A0A0C — фон приложения
mkdirSync('public/icons', { recursive: true });

// Обрезаем скруглённую рамку исходной картинки, оставляя сам рисунок.
const CROP = 72;
const meta = await sharp(SRC).metadata();
const base = await sharp(SRC)
  .extract({ left: CROP, top: CROP, width: meta.width - CROP * 2, height: meta.height - CROP * 2 })
  .toBuffer();

/** Квадратная иконка без прозрачности (iOS не любит прозрачность). */
async function icon(size, file, scale = 0.9) {
  const inner = Math.round(size * scale);
  const img = await sharp(base).resize(inner, inner).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: img, gravity: 'center' }])
    .flatten({ background: BG })
    .png()
    .toFile(`public/icons/${file}`);
}

await icon(180, 'apple-touch-icon.png');
await icon(192, 'icon-192.png');
await icon(512, 'icon-512.png');
await icon(512, 'icon-maskable-512.png', 0.72); // запас под маску Android
await icon(64, 'favicon.png');
await icon(256, 'logo-256.png');

// Тёмные splash-экраны для iOS (портрет, самые частые размеры iPhone).
const splashes = [
  [1179, 2556], [1290, 2796], [1170, 2532], [1284, 2778],
  [1125, 2436], [1242, 2688], [828, 1792], [750, 1334], [1206, 2622], [1320, 2868],
];
for (const [w, h] of splashes) {
  const logo = await sharp(base).resize(Math.round(w * 0.36)).toBuffer();
  await sharp({ create: { width: w, height: h, channels: 4, background: BG } })
    .composite([{ input: logo, gravity: 'center' }])
    .flatten({ background: BG })
    .png({ compressionLevel: 9 })
    .toFile(`public/icons/splash-${w}x${h}.png`);
}
console.log('icons done');
