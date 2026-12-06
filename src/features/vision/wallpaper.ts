/* Собирает обои для экрана блокировки iPhone из фото визуал-борда.
   Верх оставляем тёмным — там будут часы iOS. */
import type { VisionCard } from '../../db/types'
import { loadImage } from '../../lib/image'

const W = 1179
const H = 2556

/** Рисует фото «cover» в прямоугольник со скруглёнными углами. */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, r: number) {
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.clip()
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const iw = img.naturalWidth * s
  const ih = img.naturalHeight * s
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih)
  ctx.restore()
}

export async function makeWallpaper(cards: VisionCard[], title: string): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#0A0A0C'
  ctx.fillRect(0, 0, W, H)

  // Область с фото: от ~33% высоты до низа (под часами iOS).
  const top = Math.round(H * 0.34)
  const bottom = H - 230
  const pad = 36
  const gap = 22
  const photos = cards.slice(0, 6)
  const imgs = await Promise.all(photos.map((c) => loadImage(c.data)))
  const n = imgs.length
  const cols = n <= 1 ? 1 : 2
  const rows = Math.ceil(n / cols)
  const cellW = (W - pad * 2 - gap * (cols - 1)) / cols
  const cellH = (bottom - top - gap * (rows - 1)) / rows

  imgs.forEach((img, i) => {
    const row = Math.floor(i / cols)
    // последняя фото в нечётном количестве — на всю ширину
    const wide = n % 2 === 1 && i === n - 1 && cols === 2
    const col = i % cols
    const x = wide ? pad : pad + col * (cellW + gap)
    const y = top + row * (cellH + gap)
    drawCover(ctx, img, x, y, wide ? W - pad * 2 : cellW, cellH, 36)
  })

  // Неоновая подпись внизу.
  ctx.textAlign = 'center'
  ctx.font = '700 54px -apple-system, "SF Pro Display", system-ui, sans-serif'
  ctx.shadowColor = 'rgba(255,45,120,0.9)'
  ctx.shadowBlur = 28
  ctx.fillStyle = '#FF2D78'
  ctx.fillText(title, W / 2, H - 120)

  return new Promise((res) => canvas.toBlob((b) => res(b!), 'image/jpeg', 0.9))
}
