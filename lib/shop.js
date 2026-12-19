import { phone, shopHost } from './config.js'

export const categories = ['Manillas', 'Pulseras', 'Anillos', 'Collares', 'Aretes']
const cop = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})
export const price = (value) => (value == null ? 'Consultar precio' : cop.format(value))
export const normalize = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
export const whatsapp = (msg) => 'https://wa.me/' + phone + '?text=' + encodeURIComponent(msg)
export const productUrl = (p) => 'https://' + shopHost + '/?joya=' + p.id
export const photo = (n) => '/alma/' + n + '.webp'
export function filterItems(products, category, term, sort) {
  const key = normalize(term)
  const items = products.filter(
    (p) =>
      (!category || p.categoria === category) &&
      normalize([p.nombre, p.categoria, p.descripcion, ...p.opciones].join(' ')).includes(key),
  )
  if (sort === 'az') items.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  if (sort === 'asc' || sort === 'desc')
    items.sort((a, b) => {
      if (a.precio == null || b.precio == null)
        return Number(a.precio == null) - Number(b.precio == null)
      return (a.precio - b.precio) * (sort === 'asc' ? 1 : -1)
    })
  return items
}
export function reconcile(bag, products) {
  return bag.flatMap((row) => {
    const p = products.find((p) => p.id === row.id)
    if (
      !p ||
      p.agotado ||
      !p.publicado ||
      !(p.opciones.length ? p.opciones.includes(row.option) : !row.option)
    )
      return []
    return [{ ...row, qty: Math.min(99, Math.max(1, parseInt(row.qty) || 1)), p }]
  })
}
export function total(rows) {
  return rows.some((r) => r.p.precio == null) ? null : rows.reduce((t, r) => t + r.p.precio * r.qty, 0)
}
export function orderText(rows, note) {
  const amount = total(rows)
  return [
    '¡Hola, Alma! Me gustaría confirmar disponibilidad y precio de mi selección:',
    ...rows.map(
      ({ qty, p, option }) =>
        qty +
        ' × ' +
        p.nombre +
        (option ? ' (' + option + ')' : '') +
        (p.precio ? ' · ' + price(p.precio) + ' c/u' : ' · por cotizar') +
        '\n' +
        productUrl(p),
    ),
    amount === null
      ? '¿Me ayudan a cotizar el pedido?'
      : 'Subtotal de productos: ' + price(amount) + ' COP',
    note.trim() ? 'Nota: ' + note.trim() : '',
  ]
    .filter(Boolean)
    .join('\n\n')
}
