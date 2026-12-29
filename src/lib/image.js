// Shrinks a chosen poster in the browser before upload, saved as WebP (JPEG
// where the browser can't write WebP). Two sizes: the full poster, at most
// 1600px on the long side, and a small copy for the board and lists, so a board
// with many posters stays light.
const MAX_SIDE = 1600
const THUMB_WIDTH = 720
const MAX_INPUT_BYTES = 20 * 1024 * 1024

export async function preparePoster(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Please choose an image file (JPG, PNG or WebP).')
  if (file.size > MAX_INPUT_BYTES) throw new Error('That image is over 20 MB. Please choose a smaller one.')

  let bitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('That image could not be read. Try a JPG or PNG.')
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))
  try {
    const blob = await draw(bitmap, w, h, 0.85)
    const thumb = w > THUMB_WIDTH ? await draw(bitmap, THUMB_WIDTH, Math.max(1, Math.round(h * THUMB_WIDTH / w)), 0.8) : null
    return { blob, thumb, w, h, url: URL.createObjectURL(blob) }
  } finally {
    bitmap.close?.()
  }
}

async function draw(bitmap, w, h, quality) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, w, h)
  const encode = (type) => new Promise((res) => canvas.toBlob(res, type, quality))
  let blob = await encode('image/webp')
  if (!blob || blob.type !== 'image/webp') blob = await encode('image/jpeg')
  if (!blob) throw new Error('That image could not be processed.')
  return blob
}
