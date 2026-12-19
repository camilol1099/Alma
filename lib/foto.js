export const limit = 3145728
const encode = (canvas, type, quality) =>
  new Promise((resolve) => canvas.toBlob(resolve, type, quality))

// Safari no genera WebP y devuelve un PNG muy pesado. En ese caso se usa JPEG.
// Baja la calidad y luego el tamaño hasta cumplir el límite del bucket.
export async function compress(bitmap, makeCanvas = () => document.createElement('canvas')) {
  let type = 'image/webp'
  for (const side of [1800, 1500, 1200, 900]) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height))
    const canvas = makeCanvas()
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.87, 0.75, 0.6]) {
      let blob = await encode(canvas, type, quality)
      if (type === 'image/webp' && blob?.type !== type) type = 'image/jpeg'
      if (type === 'image/jpeg') {
        // JPEG no admite transparencia: el fondo queda blanco en vez de negro.
        context.globalCompositeOperation = 'destination-over'
        context.fillStyle = '#fff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        blob = await encode(canvas, type, quality)
      }
      if (blob?.type === type && blob.size <= limit) return blob
    }
  }
  return null
}
export const extension = (blob) => (blob.type === 'image/jpeg' ? '.jpg' : '.webp')
