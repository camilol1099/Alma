import React, { useEffect, useState, useRef } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Menu,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  Copy,
  Check,
} from 'lucide-react'
import { endpoint, publicKey, facebook } from '../lib/config'
import {
  categories,
  filterItems,
  photo,
  price,
  productUrl,
  orderText,
  total,
  reconcile,
  whatsapp,
} from '../lib/shop'
import { Brand, Modal, WA } from './ui'
import './store.css'

const direct = whatsapp('¡Hola, Alma! Quisiera asesoría para elegir una joya.')
const messages = [
  'Oro de 18 kilates · Diseños hechos a mano',
  'Personaliza tu manilla y elige el tejido por WhatsApp',
  'Atención por WhatsApp · +57 316 317 3950',
]
const slides = [
  [
    'Para un brillo',
    'eterno',
    'Manillas tejidas a mano con oro de 18 kilates.',
    'Ver colección',
    '',
    '/portada.webp',
  ],
  [
    'Hilo negro',
    'y oro',
    'Elige la combinación de tejido y balines que más te guste.',
    'Ver pulseras',
    'Pulseras',
    photo(15),
  ],
  [
    'Un corazón',
    'de oro',
    'Descubre los anillos de Alma y consulta tu talla.',
    'Ver anillos',
    'Anillos',
    photo(20),
  ],
]
function useStored(k, initial) {
  const [value, change] = useState(() => {
    try {
      const v = JSON.parse(localStorage.getItem(k))
      return Array.isArray(v) ? v : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(k, JSON.stringify(value))
    } catch {
      /* almacenamiento desactivado */
    }
  }, [k, value])
  return [value, change]
}
function Ribbon() {
  const [index, set] = useState(0)
  return (
    <div className="ribbon">
      <button aria-label="Aviso anterior" onClick={() => set((index + 2) % 3)}>
        <ChevronLeft size={15} />
      </button>
      <a key={index} href={direct} target="_blank" rel="noreferrer">
        {messages[index]}
      </a>
      <button aria-label="Aviso siguiente" onClick={() => set((index + 1) % 3)}>
        <ChevronRight size={15} />
      </button>
    </div>
  )
}
function Campaign({ go }) {
  const [index, set] = useState(0)
  const start = useRef(0)
  const [h1, h2, copy, cta, cat] = slides[index]
  const move = (d) => set((i) => (i + d + slides.length) % slides.length)
  return (
    <section
      className={'campaign slide-' + index}
      aria-label="Colecciones de Alma"
      onTouchStart={(e) => (start.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - start.current
        if (Math.abs(dx) > 55) move(dx > 0 ? -1 : 1)
      }}
    >
      {slides.map((s, i) => (
        <div key={i} className={'scene scene' + i + (i === index ? ' visible' : '')} aria-hidden="true">
          <img src={s[5]} alt="" fetchPriority={i === 0 ? 'high' : 'low'} />
        </div>
      ))}
      <div className="headline" aria-live="polite" key={index}>
        <h1>
          {h1}
          <br />
          {h2}
        </h1>
        <p>{copy}</p>
        <button className="action light" onClick={() => go(cat)}>
          {cta}
          <ArrowRight size={20} />
        </button>
      </div>
      <div className="slider-tabs">
        {slides.map((s, i) => (
          <button
            aria-current={i === index}
            aria-label={'Mostrar ' + s[0] + ' ' + s[1]}
            key={i}
            onClick={() => set(i)}
          />
        ))}
      </div>
      <div className="slide-controls">
        <button className="icon" aria-label="Anterior" onClick={() => move(-1)}>
          <ChevronLeft />
        </button>
        <button className="icon" aria-label="Siguiente" onClick={() => move(1)}>
          <ChevronRight />
        </button>
      </div>
    </section>
  )
}
function Quantity({ value, onChange }) {
  return (
    <div className="quantity">
      <button
        className="icon"
        aria-label="Disminuir cantidad"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={15} />
      </button>
      <span>{value}</span>
      <button
        className="icon"
        aria-label="Aumentar cantidad"
        disabled={value >= 99}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={15} />
      </button>
    </div>
  )
}
function Product({ p, add, like }) {
  const [i, set] = useState(0)
  const [option, choose] = useState(p.opciones[0] || '')
  const [qty, amount] = useState(1)
  const [copied, copy] = useState(false)
  const url = productUrl(p)
  const msg =
    '¡Hola, Alma! Quisiera consultar ' +
    (p.precio ? 'disponibilidad' : 'precio y disponibilidad') +
    ' de ' +
    qty +
    ' × ' +
    p.nombre +
    (option ? ' (' + option + ')' : '') +
    '. ' +
    url
  return (
    <div className="quick">
      <div className="photo">
        <img src={p.fotos[i]} alt={p.nombre} key={i} />
        {p.fotos.length > 1 && (
          <div className="thumbs">
            {p.fotos.map((src, n) => (
              <button
                key={src}
                aria-label={'Ver foto ' + (n + 1)}
                aria-pressed={n === i}
                onClick={() => {
                  set(n)
                  if (p.opciones.length === p.fotos.length) choose(p.opciones[n])
                }}
              >
                <img src={src} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="details">
        <h2>{p.nombre}</h2>
        <div className="value">{p.precio ? price(p.precio) + ' COP' : 'Precio por cotizar'}</div>
        <p>{p.descripcion}</p>
        {p.opciones.length > 0 && (
          <label>
            Elige una opción
            <select
              value={option}
              onChange={(e) => {
                choose(e.target.value)
                if (p.opciones.length === p.fotos.length) set(e.target.selectedIndex)
              }}
            >
              {p.opciones.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
        )}
        <div className="flex">
          {!p.agotado && <Quantity value={qty} onChange={amount} />}
          {like(p)}
        </div>
        <button className="action" disabled={p.agotado} onClick={() => add(p, option, qty)}>
          <ShoppingBag size={19} />
          {p.agotado ? 'Agotado' : 'Agregar a la bolsa'}
        </button>
        <a
          className="action talk"
          target="_blank"
          rel="noreferrer"
          href={whatsapp(
            p.agotado ? 'Hola, ¿cuándo volverá a estar disponible ' + p.nombre + '? ' + url : msg,
          )}
        >
          <WA size={20} /> Consultar por WhatsApp
        </a>
        <button
          className="share"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url)
              copy(true)
            } catch {
              window.prompt('Enlace de la joya', url)
            }
          }}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? 'Enlace copiado' : 'Copiar enlace'}
        </button>
      </div>
    </div>
  )
}
function Bag({ rows, edit, go, note, set }) {
  const amount = total(rows)
  return (
    <>
      <h2>Mi bolsa</h2>
      {!rows.length ? (
        <div className="empty">
          <p>Tu bolsa está vacía.</p>
          <button className="action" onClick={() => go('')}>
            Explorar joyas
          </button>
        </div>
      ) : (
        <>
          {rows.map(({ p, qty, option }, i) => (
            <div className="bag-row" key={p.id + option}>
              <img
                src={
                  p.fotos[
                    p.opciones.length === p.fotos.length ? Math.max(0, p.opciones.indexOf(option)) : 0
                  ]
                }
                alt=""
              />
              <div>
                <strong>{p.nombre}</strong>
                {option && <p>{option}</p>}
                <p>{p.precio ? price(p.precio * qty) : 'Por cotizar'}</p>
                <Quantity value={qty} onChange={(v) => edit(i, v)} />
              </div>
              <button className="icon" aria-label={'Quitar ' + p.nombre} onClick={() => edit(i, 0)}>
                <Trash2 size={18} />
              </button>
            </div>
          ))}
          <label className="note">
            Nota para Alma
            <textarea
              value={note}
              onChange={(e) => set(e.target.value)}
              rows={2}
              maxLength={400}
              placeholder="Medida, color del hilo o personalización"
            />
          </label>
          <div className="flex amount">
            <strong>Subtotal</strong>
            <span>{amount == null ? 'Por cotizar' : price(amount) + ' COP'}</span>
          </div>
          <p>
            Confirma {amount == null ? 'el precio, ' : ''}la disponibilidad y la entrega con Alma antes
            de pagar.
          </p>
          <a className="action" href={whatsapp(orderText(rows, note))} target="_blank" rel="noreferrer">
            <WA />
            {amount == null ? 'Cotizar por WhatsApp' : 'Pedir por WhatsApp'}
          </a>
          <button className="continue" onClick={() => go('')}>
            Seguir comprando
          </button>
        </>
      )}
    </>
  )
}
export default function Store() {
  const [items, set] = useState([])
  const [state, status] = useState('loading')
  const [retry, refresh] = useState(0)
  const [modal, open] = useState('')
  const [detail, select] = useState(null)
  const [favs, save] = useStored('alma-favs', [])
  const [bag, update] = useStored('alma-bag', [])
  const [category, filter] = useState('')
  const [term, search] = useState('')
  const [sort, order] = useState('')
  const [limit, show] = useState(8)
  const [query, input] = useState('')
  const [note, setNote] = useState('')
  const [notice, notify] = useState('')
  const catalog = useRef(null)
  useEffect(() => {
    let live = true
    async function get() {
      try {
        const response = await fetch(
          endpoint +
            '/rest/v1/alma_productos?select=*&publicado=eq.true&order=destacado.desc,creado.desc',
          { headers: { apikey: publicKey }, signal: AbortSignal.timeout(15000), cache: 'no-store' },
        )
        if (!response.ok) throw Error()
        const list = await response.json()
        if (!live) return
        set(list)
        status('ready')
        const id = new URLSearchParams(location.search).get('joya')
        if (id) {
          const item = list.find((p) => p.id === id)
          if (item) {
            select(item)
            open('Detalle')
          } else notify('Esta joya ya no está en el catálogo.')
        }
      } catch {
        if (live) status('error')
      }
    }
    get()
    return () => {
      live = false
    }
  }, [retry])
  const rows = reconcile(bag, items)
  const count = rows.reduce((sum, r) => sum + r.qty, 0)
  const results = filterItems(items, category, term, sort)
  const cleanRows = (rs) => rs.map(({ id, option, qty }) => ({ id, option, qty }))
  const close = () => {
    open('')
    select(null)
    input('')
    if (location.search.includes('joya=')) history.replaceState(null, '', '/')
  }
  function go(cat = '', text = '') {
    close()
    filter(cat)
    search(text)
    order('')
    show(8)
    requestAnimationFrame(() =>
      catalog.current.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      }),
    )
  }
  function add(p, option, qty) {
    const rs = cleanRows(rows)
    const found = rs.find((r) => r.id === p.id && r.option === option)
    if (found) found.qty = Math.min(99, found.qty + qty)
    else rs.push({ id: p.id, option, qty })
    update(rs)
    close()
    open('Bolsa')
  }
  const edit = (i, v) => {
    if (!v && rows.length === 1) setNote('')
    update(
      cleanRows(rows)
        .map((r, j) => (i === j ? { ...r, qty: v } : r))
        .filter((r) => r.qty),
    )
  }
  const like = (p) => (
    <button
      className="icon heart"
      aria-label={(favs.includes(p.id) ? 'Quitar de favoritos ' : 'Guardar en favoritos ') + p.nombre}
      aria-pressed={favs.includes(p.id)}
      onClick={() => save(favs.includes(p.id) ? favs.filter((id) => id !== p.id) : [...favs, p.id])}
    >
      <Heart size={21} fill={favs.includes(p.id) ? 'currentColor' : 'none'} />
    </button>
  )
  const detailOf = (p) => {
    select(p)
    open('Detalle')
    history.replaceState(null, '', '/?joya=' + p.id)
  }
  const smallList = (list) =>
    list.map((p) => (
      <button key={p.id} className="mini" onClick={() => detailOf(p)}>
        <img src={p.fotos[0]} alt="" />
        <span>
          {p.nombre}
          <small>{p.agotado ? 'Agotado' : price(p.precio)}</small>
        </span>
        <ArrowUpRight size={19} />
      </button>
    ))
  const matches = filterItems(items, '', query, '')
  const saved = items.filter((p) => favs.includes(p.id))
  const nav = (
    <>
      <a href="/" className={category ? '' : 'selected'}>
        Inicio
      </a>
      {categories.map((c) => (
        <button className={category === c ? 'selected' : ''} key={c} onClick={() => go(c)}>
          {c}
        </button>
      ))}
    </>
  )
  return (
    <>
      <Ribbon />
      <header className="site-header">
        <button className="icon mobile" aria-label="Menú" onClick={() => open('Menú')}>
          <Menu />
        </button>
        <a href="/" aria-label="Alma 18 Kilates, inicio">
          <Brand />
        </a>
        <nav>{nav}</nav>
        <div className="utilities">
          <button className="icon find" aria-label="Buscar" onClick={() => open('Buscar')}>
            <Search />
          </button>
          <button className="icon" aria-label="Favoritos" onClick={() => open('Favoritos')}>
            <Heart />
            {saved.length > 0 && <span>{saved.length}</span>}
          </button>
          <button
            className="icon"
            aria-label={'Bolsa, ' + count + ' piezas'}
            onClick={() => open('Bolsa')}
          >
            <ShoppingBag />
            <span>{count}</span>
          </button>
        </div>
      </header>
      <main>
        <Campaign go={go} />
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        <section className="categories">
          <h2>Compra por categoría</h2>
          <div className="category-strip">
            {categories.map((c, i) => (
              <button key={c} onClick={() => go(c)}>
                <img src={photo([12, 46, 20, 28, 61][i])} alt="" loading="lazy" />
                <span>
                  {c}
                  <ArrowUpRight size={21} />
                </span>
              </button>
            ))}
          </div>
        </section>
        <section className="catalog" ref={catalog} id="coleccion">
          <div className="catalog-top">
            <h2>{term ? 'Resultados' : category || 'Colección Alma'}</h2>
            <div className="sort">
              <select
                aria-label="Categoría"
                value={category}
                onChange={(e) => {
                  filter(e.target.value)
                  show(8)
                }}
              >
                <option value="">Todas las joyas</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <select aria-label="Ordenar" value={sort} onChange={(e) => order(e.target.value)}>
                <option value="">Destacados</option>
                <option value="asc">Menor precio</option>
                <option value="desc">Mayor precio</option>
                <option value="az">Nombre A–Z</option>
              </select>
            </div>
          </div>
          {term && (
            <p>
              “{term}” ·{' '}
              <button className="under" onClick={() => go('')}>
                Limpiar búsqueda
              </button>
            </p>
          )}
          {state === 'error' ? (
            <div role="alert" className="empty">
              <p>No pudimos cargar la colección.</p>
              <button
                className="action"
                onClick={() => {
                  status('loading')
                  refresh((x) => x + 1)
                }}
              >
                Reintentar
              </button>
            </div>
          ) : state === 'loading' ? (
            <p>Cargando joyas…</p>
          ) : results.length === 0 ? (
            <div className="empty">
              <p>No encontramos joyas para esta selección.</p>
              <button className="under" onClick={() => go('')}>
                Ver toda la colección
              </button>
            </div>
          ) : (
            <div className="grid">
              {results.slice(0, limit).map((p, i) => (
                <article key={p.id} style={{ '--i': i % 4 }}>
                  <button onClick={() => detailOf(p)} className="piece">
                    <div className="piece-img">
                      <img loading="lazy" src={p.fotos[0]} alt="" />
                      {p.fotos[1] && <img className="second" loading="lazy" src={p.fotos[1]} alt="" />}
                      <span>Vista rápida</span>
                    </div>
                    <strong>{p.nombre}</strong>
                    <small>{p.agotado ? 'Agotado' : price(p.precio)}</small>
                  </button>
                  {like(p)}
                </article>
              ))}
            </div>
          )}
          {limit < results.length && (
            <button className="action load" onClick={() => show(limit + 8)}>
              Ver más joyas <Plus size={18} />
            </button>
          )}
        </section>
        <section className="story">
          <img
            src={photo(66)}
            alt="Manillas negras con balines y medalla sobre el cojín de Alma"
            loading="lazy"
          />
          <div>
            <h2>Tu manilla, a tu gusto</h2>
            <p>
              En Sabana de Torres tejemos cada manilla a mano. Elige el color del hilo, el tejido y los
              detalles en oro de 18 kilates con nuestra ayuda.
            </p>
            <a
              className="action"
              href={whatsapp(
                '¡Hola, Alma! Quiero personalizar una manilla. ¿Qué tejidos y colores tienen?',
              )}
              target="_blank"
              rel="noreferrer"
            >
              <WA size={20} />
              Personalizar por WhatsApp
            </a>
          </div>
        </section>
      </main>
      <footer>
        <a href="/" aria-label="Alma, inicio">
          <img
            src={photo(67)}
            alt="Alma 18 kilates, para un brillo eterno"
            width="160"
            height="160"
            loading="lazy"
          />
        </a>
        <div>
          <h3>Colecciones</h3>
          {categories.map((c) => (
            <button key={c} onClick={() => go(c)}>
              {c}
            </button>
          ))}
        </div>
        <div>
          <h3>Atención al cliente</h3>
          <button onClick={() => open('Cómo comprar')}>Cómo comprar</button>
          <button onClick={() => open('Favoritos')}>Mis favoritos</button>
          <button onClick={() => open('Bolsa')}>Mi bolsa</button>
        </div>
        <div>
          <h3>Hablemos</h3>
          <a href={direct} target="_blank" rel="noreferrer">
            +57 316 317 3950 <ArrowUpRight size={16} />
          </a>
          <a href={facebook} target="_blank" rel="noreferrer">
            Facebook <ArrowUpRight size={16} />
          </a>
          <p>Sabana de Torres, Santander</p>
        </div>
        <small>© {new Date().getFullYear()} Alma 18 Kilates</small>
      </footer>
      <a
        href={direct}
        className="wa"
        aria-label="Hablar con Alma por WhatsApp"
        target="_blank"
        rel="noreferrer"
      >
        <WA size={30} />
      </a>
      {modal && (
        <Modal key={modal} name={modal} kind={detail ? 'dialog' : 'drawer'} onClose={close}>
          {detail ? (
            <Product p={detail} add={add} like={like} />
          ) : (
            <div className="side">
              {modal !== 'Bolsa' && <h2>{modal}</h2>}
              {modal === 'Menú' && (
                <nav>
                  {nav}
                  <button onClick={() => open('Favoritos')}>Favoritos</button>
                  <button onClick={() => open('Cómo comprar')}>Cómo comprar</button>
                </nav>
              )}
              {modal === 'Bolsa' && <Bag rows={rows} edit={edit} go={go} note={note} set={setNote} />}
              {modal === 'Favoritos' &&
                (saved.length ? (
                  smallList(saved)
                ) : (
                  <div className="empty">
                    <p>Guarda tus joyas favoritas con el corazón.</p>
                    <button className="action" onClick={() => go('')}>
                      Ver colección
                    </button>
                  </div>
                ))}
              {modal === 'Buscar' && (
                <>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      go('', query.trim())
                    }}
                  >
                    <input
                      autoFocus
                      type="search"
                      aria-label="Buscar joyas"
                      placeholder="Busca por nombre, color o diseño"
                      value={query}
                      onChange={(e) => input(e.target.value)}
                    />
                    <button className="icon" aria-label="Ver resultados">
                      <Search />
                    </button>
                  </form>
                  {!matches.length ? (
                    <p>No hay resultados. Intenta con otro nombre o color.</p>
                  ) : (
                    <>
                      {smallList(matches.slice(0, 5))}
                      <button className="action" onClick={() => go('', query.trim())}>
                        Ver resultados ({matches.length})
                      </button>
                    </>
                  )}
                </>
              )}
              {modal === 'Cómo comprar' && (
                <div className="help">
                  <p>
                    Elige tus joyas y agrégalas a la bolsa. Si quieres una medida, una inicial o un color
                    especial, escríbelo en la nota.
                  </p>
                  <p>
                    Abre el pedido en WhatsApp y envía el mensaje. Alma te confirmará el precio en pesos
                    colombianos, la disponibilidad, la entrega y los medios de pago.
                  </p>
                  <p>La bolsa no reserva inventario ni genera cobros.</p>
                  <a href={direct} target="_blank" rel="noreferrer" className="action">
                    Hablar con Alma
                  </a>
                </div>
              )}
            </div>
          )}
        </Modal>
      )}
    </>
  )
}
