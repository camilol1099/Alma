import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compress, extension, limit } from '../lib/foto.js'

function fake(size, webp = true) {
  const calls = []
  const make = () => ({
    getContext: () => ({ drawImage() {}, fillRect() {} }),
    toBlob(done, type, quality) {
      const real = type === 'image/webp' && !webp ? 'image/png' : type
      calls.push({ type, quality, side: Math.max(this.width, this.height) })
      done({ type: real, size: size(this, quality, real) })
    },
  })
  return { make, calls }
}
const photo = { width: 4032, height: 3024 }

test('Una foto normal queda en WebP de 1800 px al primer intento', async () => {
  const { make, calls } = fake(() => 500000)
  const blob = await compress(photo, make)
  assert.equal(extension(blob), '.webp')
  assert.deepEqual(calls, [{ type: 'image/webp', quality: 0.87, side: 1800 }])
})
test('Safari entrega PNG y la foto se guarda como JPEG', async () => {
  const { make, calls } = fake((c, q, type) => (type === 'image/png' ? limit * 2 : 700000), false)
  const blob = await compress(photo, make)
  assert.equal(blob.type, 'image/jpeg')
  assert.equal(extension(blob), '.jpg')
  assert.equal(calls.length, 2)
})
test('Una foto muy pesada baja de calidad y tamaño hasta cumplir el límite', async () => {
  const { make, calls } = fake((c, q) => c.width * c.height * q * 3)
  const blob = await compress(photo, make)
  assert.ok(blob.size <= limit)
  assert.ok(calls.at(-1).side < 1800)
})
test('Si nada cumple el límite no devuelve una foto', async () => {
  assert.equal(await compress(photo, fake(() => limit + 1).make), null)
})
