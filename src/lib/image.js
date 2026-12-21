// Shrinks a chosen poster in the browser before upload: at most 1600px on the
// long side, saved as WebP (JPEG where the browser can't write WebP).
const MAX_SIDE = 1600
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
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h)
  bitmap.close?.()

  const encode = (type, q) => new Promise((res) => canvas.toBlob(res, type, q))
  let blob = await encode('image/webp', 0.85)
  if (!blob || blob.type !== 'image/webp') blob = await encode('image/jpeg', 0.88)
  if (!blob) throw new Error('That image could not be processed.')
  return { blob, w, h, url: URL.createObjectURL(blob) }
}
