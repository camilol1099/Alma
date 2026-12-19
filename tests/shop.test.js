import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filterItems, reconcile, orderText, whatsapp, total, price } from '../lib/shop.js'
import handler from '../api/latido.js'
const p = {
  id: 'a',
  nombre: 'Corazón',
  categoria: 'Anillos',
  descripcion: 'Oro',
  opciones: [],
  publicado: true,
  precio: 123000,
}
const q = {
  ...p,
  id: 'b',
  nombre: 'Tejido',
  opciones: ['Rojo', 'Azul'],
  precio: null,
  categoria: 'Manillas',
}
const list = [q, p]
const bag = [
  { id: 'a', option: '', qty: 2 },
  { id: 'b', option: 'Rojo', qty: 1 },
]
test('Filtra acentos, opciones y categorías sin cambiar los productos', () => {
  assert.deepEqual(filterItems(list, '', 'corazon', ''), [p])
  assert.deepEqual(filterItems(list, 'Manillas', 'azul', ''), [q])
  assert.deepEqual(filterItems(list, 'Anillos', 'azul', ''), [])
  for (const order of ['asc', 'desc']) assert.deepEqual(filterItems(list, '', '', order), [p, q])
  assert.equal(list[0], q)
})
test('Los precios faltantes se cotizan y el pedido lleva opción, enlaces y nota', () => {
  const rows = reconcile(bag, list)
  assert.equal(total(rows), null)
  const url = new URL(whatsapp(orderText(rows, 'Para María & Ana')))
  const msg = url.searchParams.get('text')
  assert.equal(url.pathname, '/573163173950')
  for (const s of [
    '2 × Corazón',
    'Tejido (Rojo)',
    'Para María & Ana',
    '?joya=a',
    '?joya=b',
    'por cotizar',
  ])
    assert.ok(msg.includes(s))
  assert.ok(!msg.includes('Subtotal'))
})
test('El precio se actualiza y se retiran piezas agotadas, ocultas u opciones obsoletas', () => {
  const rows = reconcile(bag, [
    { ...p, precio: 72000 },
    { ...q, agotado: true },
  ])
  assert.equal(total(rows), 144000)
  assert.match(price(144000), /144.000/)
  assert.deepEqual(
    reconcile(bag, [
      { ...p, publicado: false },
      { ...q, opciones: ['Negro'] },
    ]),
    [],
  )
  assert.equal(reconcile([{ ...bag[0], qty: 155 }], list)[0].qty, 99)
})
test('El latido solo acepta GET autorizado, sin caché y detecta una caída', async (t) => {
  const saved = process.env.CRON_SECRET
  process.env.CRON_SECRET = 'test-secret'
  t.after(() => {
    if (saved) process.env.CRON_SECRET = saved
    else delete process.env.CRON_SECRET
  })
  const res = {
    setHeader(k, v) {
      assert.match(v, /no-store/)
    },
    status(n) {
      this.code = n
      return this
    },
    end() {
      return this.code
    },
    json() {
      return this.code
    },
  }
  const req = { method: 'GET', headers: {} }
  assert.equal(await handler(req, res), 401)
  assert.equal(await handler({ ...req, method: 'POST' }, res), 405)
  req.headers.authorization = 'Bearer test-secret'
  let ok = true
  t.mock.method(globalThis, 'fetch', async () => ({ ok, json: async () => [] }))
  assert.equal(await handler(req, res), 200)
  ok = false
  assert.equal(await handler(req, res), 503)
})
