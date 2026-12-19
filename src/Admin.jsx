import React, { useEffect, useState, useRef } from 'react'
import { createClient } from '@supabase/supabase-js'
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  LogOut,
  Plus,
  Search,
  KeyRound,
  X,
  Pencil,
  Eye,
  EyeOff,
} from 'lucide-react'
import { endpoint, publicKey, shopHost } from '../lib/config'
import { price, categories, filterItems, productUrl } from '../lib/shop'
import { Brand, Modal } from './ui'
import './admin.css'

const db = createClient(endpoint, publicKey, {
  auth: { detectSessionInUrl: false, storage: sessionStorage },
})
const table = 'alma_productos'
const bucket = 'alma-fotos'
const owner = '8aa882d6-bc08-4981-8b04-f029a6481217'
const email = 'admin@alma18kilates.invalid'
const shop = 'https://' + shopHost
const blank = {
  nombre: '',
  categoria: 'Manillas',
  descripcion: '',
  precio: null,
  fotos: [],
  opciones: [],
  destacado: false,
  publicado: false,
  agotado: false,
}
const feedback = (error) =>
  error?.message?.includes('fetch')
    ? 'No hay conexión con Supabase. Vuelve a intentarlo.'
    : 'No se pudo guardar. Comprueba la sesión y los datos.'
function Login() {
  const [message, say] = useState('')
  const [busy, wait] = useState(false)
  const [show, toggle] = useState(false)
  async function enter(e) {
    e.preventDefault()
    wait(true)
    say('')
    const values = new FormData(e.currentTarget)
    try {
      if (values.get('user').trim().toLowerCase() !== 'admin') throw Error()
      const { error, data } = await db.auth.signInWithPassword({ email, password: values.get('pass') })
      if (error || data.user?.id !== owner) throw Error()
    } catch {
      say('No se pudo iniciar sesión. Revisa el usuario y la contraseña.')
    } finally {
      wait(false)
    }
  }
  return (
    <main className="login">
      <form onSubmit={enter}>
        <Brand />
        <h1>Administración de la tienda</h1>
        <label>
          Usuario
          <input autoComplete="username" name="user" required />
        </label>
        <label>
          Contraseña
          <div className="pass">
            <input
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              name="pass"
              required
            />
            <button
              type="button"
              aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              className="icon"
              onClick={() => toggle(!show)}
            >
              {show ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
        </label>
        {message && (
          <p className="error" role="alert">
            {message}
          </p>
        )}
        <button disabled={busy} className="action">
          {busy ? 'Verificando…' : 'Ingresar'}
        </button>
        <a href={shop}>
          Volver a la tienda <ArrowUpRight size={16} />
        </a>
      </form>
    </main>
  )
}
function Security({ close }) {
  const [message, say] = useState('')
  const [busy, wait] = useState(false)
  async function change(e) {
    e.preventDefault()
    const input = new FormData(e.currentTarget)
    const password = input.get('new')
    if (password !== input.get('repeat')) return say('Las contraseñas no coinciden.')
    if (password === input.get('old')) return say('Elige una contraseña diferente.')
    wait(true)
    try {
      const { error } = await db.auth.signInWithPassword({ email, password: input.get('old') })
      if (error) return say('Revisa la contraseña actual.')
      const result = await db.auth.updateUser({ password, data: { clave_actualizada: true } })
      if (result.error) return say('Supabase rechazó la contraseña. Prueba con otra.')
      await db.auth.signOut({ scope: 'others' })
      close('Contraseña actualizada.')
    } catch {
      say('No pudimos comprobar el cambio. Revisa la conexión.')
    } finally {
      wait(false)
    }
  }
  return (
    <Modal name="Cambiar contraseña" kind="dialog" onClose={() => !busy && close()}>
      <form className="security" onSubmit={change}>
        <h2>Cambiar contraseña</h2>
        <label>
          Contraseña actual
          <input type="password" autoComplete="current-password" name="old" required />
        </label>
        <label>
          Nueva contraseña (mínimo 12 caracteres)
          <input type="password" autoComplete="new-password" minLength={12} name="new" required />
        </label>
        <label>
          Repite la nueva contraseña
          <input type="password" autoComplete="new-password" name="repeat" required />
        </label>
        {message && (
          <p className="error" role="alert">
            {message}
          </p>
        )}
        <button className="action" disabled={busy}>
          Guardar contraseña
        </button>
      </form>
    </Modal>
  )
}
async function prepare(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 16 * 1024 * 1024)
    throw Error('Usa JPG, PNG o WebP de hasta 16 MB.')
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) throw Error('No se pudo abrir la imagen. Prueba otra foto.')
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.87))
  if (!blob || blob.size > 3145728)
    throw Error('La foto es demasiado grande. Prueba una de menor resolución.')
  return blob
}
function Edit({ original, done }) {
  const [p, set] = useState(original)
  const [variants, options] = useState(p.opciones.join(', '))
  const [busy, wait] = useState('')
  const [message, say] = useState('')
  const [confirm, ask] = useState(false)
  const pending = useRef(new Map())
  const setField = (field, value) => set((prev) => ({ ...prev, [field]: value }))
  useEffect(
    () => () => {
      for (const src of pending.current.keys()) URL.revokeObjectURL(src)
    },
    [],
  )
  function move(i, j) {
    const array = [...p.fotos]
    ;[array[i], array[j]] = [array[j], array[i]]
    setField('fotos', array)
  }
  async function images(e) {
    const files = Array.from(e.target.files)
    e.target.value = ''
    if (files.length + p.fotos.length > 8) return say('Puedes tener hasta 8 imágenes por producto.')
    wait('Preparando fotos…')
    say('')
    try {
      const sources = []
      for (const file of files) {
        const blob = await prepare(file)
        const src = URL.createObjectURL(blob)
        pending.current.set(src, { blob, path: crypto.randomUUID() + '.webp' })
        sources.push(src)
      }
      setField('fotos', [...p.fotos, ...sources])
    } catch (err) {
      say(err.message)
    } finally {
      wait('')
    }
  }
  const protect = (query) => query.eq('id', original.id).eq('revision', original.revision)
  async function save(e) {
    e.preventDefault()
    const opciones = [
      ...new Set(
        variants
          .split(',')
          .map((v) => v.trim())
          .filter(Boolean),
      ),
    ]
    if (opciones.length > 20 || opciones.some((v) => v.length > 60))
      return say('Usa hasta 20 opciones de máximo 60 caracteres.')
    if (!p.fotos.length) return say('Agrega al menos una imagen.')
    if (p.nombre.trim().length < 2 || p.descripcion.trim().length < 2)
      return say('Completa el nombre y la descripción.')
    say('')
    wait('Guardando…')
    try {
      const fotos = []
      for (const src of p.fotos) {
        const entry = pending.current.get(src)
        if (!entry) {
          fotos.push(src)
          continue
        }
        if (!entry.url) {
          const { error } = await db.storage
            .from(bucket)
            .upload(entry.path, entry.blob, { contentType: entry.blob.type })
          if (error) return say('No se pudo subir la foto. Verifica tu conexión y vuelve a guardar.')
          entry.url = db.storage.from(bucket).getPublicUrl(entry.path).data.publicUrl
        }
        fotos.push(entry.url)
      }
      const record = {
        ...p,
        nombre: p.nombre.trim(),
        descripcion: p.descripcion.trim(),
        fotos,
        opciones,
        revision: crypto.randomUUID(),
      }
      const operation = p.id ? protect(db.from(table).update(record)) : db.from(table).insert(record)
      const { data, error } = await operation.select('id').maybeSingle()
      if (error) throw error
      if (!data) return say('La ficha se modificó en otra sesión. Vuelve al catálogo y ábrela de nuevo.')
      done('Producto guardado.')
    } catch (err) {
      say(feedback(err))
    } finally {
      wait('')
    }
  }
  async function remove() {
    wait('Eliminando…')
    try {
      const { error, data } = await protect(db.from(table).delete()).select('id').maybeSingle()
      if (error || !data)
        return say('No se pudo eliminar. Actualiza el catálogo antes de intentarlo de nuevo.')
      done('Producto eliminado.')
    } finally {
      wait('')
      ask(false)
    }
  }
  return (
    <main className="workspace">
      <button className="back" disabled={!!busy} onClick={() => done()}>
        <ArrowLeft size={17} /> Catálogo
      </button>
      <form onSubmit={save}>
        <div className="title">
          <h1>{p.id ? 'Editar producto' : 'Nuevo producto'}</h1>
          <button disabled={!!busy} className="action">
            {busy || 'Guardar cambios'}
          </button>
        </div>
        {message && (
          <p role="alert" className="error">
            {message}
          </p>
        )}
        <fieldset className="editor" disabled={!!busy}>
          <section>
            <h2>Información de la joya</h2>
            <label>
              Nombre
              <input
                required
                maxLength={90}
                value={p.nombre}
                onChange={(e) => setField('nombre', e.target.value)}
              />
            </label>
            <label>
              Categoría
              <select value={p.categoria} onChange={(e) => setField('categoria', e.target.value)}>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Precio en pesos colombianos
              <input
                type="number"
                min={1}
                max={999999999}
                step="1"
                value={p.precio ?? ''}
                placeholder="Cotizar por WhatsApp"
                onChange={(e) =>
                  setField('precio', e.target.value === '' ? null : Number(e.target.value))
                }
              />
              <small>Deja el campo vacío para cotizar.</small>
            </label>
            <label>
              Descripción
              <textarea
                rows={5}
                required
                maxLength={1500}
                value={p.descripcion}
                onChange={(e) => setField('descripcion', e.target.value)}
              />
            </label>
            <label>
              Opciones separadas por comas
              <input
                value={variants}
                placeholder="Rojo, Negro"
                onChange={(e) => options(e.target.value)}
              />
              <small>Si hay una foto por opción, usa el mismo orden en la galería.</small>
            </label>
          </section>
          <section>
            <h2>Fotos del producto</h2>
            <small>La primera es la portada. Máximo 8 fotos públicas. JPG, PNG o WebP.</small>
            <div className="photos">
              {p.fotos.map((src, i) => (
                <figure key={src}>
                  <img src={src} alt={'Foto ' + (i + 1)} />
                  <div>
                    <button
                      type="button"
                      aria-label="Mover a la izquierda"
                      disabled={!i}
                      onClick={() => move(i, i - 1)}
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <button
                      type="button"
                      aria-label={'Quitar foto ' + (i + 1)}
                      onClick={() =>
                        setField(
                          'fotos',
                          p.fotos.filter((s) => s !== src),
                        )
                      }
                    >
                      <X size={17} />
                    </button>
                    <button
                      type="button"
                      aria-label="Mover a la derecha"
                      disabled={i === p.fotos.length - 1}
                      onClick={() => move(i, i + 1)}
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </figure>
              ))}
            </div>
            <label className="upload">
              <ImagePlus size={18} />
              Agregar fotos
              <input
                type="file"
                disabled={p.fotos.length >= 8}
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={images}
              />
            </label>
            <h2>Visibilidad</h2>
            {Object.entries({
              publicado: 'Publicado en la tienda',
              destacado: 'Destacar en la colección',
              agotado: 'Agotado',
            }).map(([field, title]) => (
              <label className="checkbox" key={field}>
                <input
                  type="checkbox"
                  checked={p[field]}
                  onChange={(e) => setField(field, e.target.checked)}
                />
                {title}
              </label>
            ))}
            {p.id && (
              <button type="button" className="delete" onClick={() => ask(true)}>
                Eliminar producto
              </button>
            )}
          </section>
        </fieldset>
        <div className="bottom">
          <button type="button" disabled={!!busy} onClick={() => done()}>
            Cancelar
          </button>
          <button className="action" disabled={!!busy}>
            {busy || 'Guardar cambios'}
          </button>
        </div>
      </form>
      {confirm && (
        <Modal name="Eliminar producto" kind="dialog" onClose={() => !busy && ask(false)}>
          <div className="security">
            <h2>¿Eliminar {p.nombre}?</h2>
            <p>
              La ficha se borrará del catálogo. Para ocultarla temporalmente, desmarca «Publicado en la
              tienda».
            </p>
            <div className="title">
              <button disabled={!!busy} onClick={() => ask(false)}>
                Cancelar
              </button>
              <button className="action" disabled={!!busy} onClick={remove}>
                Eliminar
              </button>
            </div>
          </div>
        </Modal>
      )}
    </main>
  )
}
export default function Admin() {
  const [active, access] = useState(null)
  const [rows, load] = useState([])
  const [edit, select] = useState(null)
  const [busy, wait] = useState(true)
  const [message, say] = useState('')
  const [term, search] = useState('')
  const [scope, filter] = useState('')
  const [security, toggle] = useState(false)
  const [initial, initialKey] = useState(false)
  async function reload() {
    wait(true)
    const { error, data } = await db.from(table).select('*').order('creado', { ascending: false })
    if (error) say('No pudimos actualizar el catálogo. Comprueba la conexión.')
    else load(data)
    wait(false)
  }
  function done(text = '') {
    select(null)
    say(text)
    search('')
    filter('')
    window.scrollTo(0, 0)
    reload()
  }
  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((event, session) => {
      access(session?.user?.id === owner)
      initialKey(!session?.user?.user_metadata?.clave_actualizada)
      if (!session) {
        load([])
        select(null)
        toggle(false)
        say('')
      }
    })
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (active) reload()
  }, [active])
  if (active === null) return <main className="workspace">Verificando sesión…</main>
  if (!active) return <Login />
  const found = filterItems(rows, scope, term, '')
  return (
    <>
      <header className="admin-header">
        <Brand />
        <a href={shop} target="_blank" rel="noreferrer">
          Ver tienda <ArrowUpRight size={16} />
        </a>
        <button onClick={() => toggle(true)} aria-label="Cambiar contraseña">
          <KeyRound size={18} />
          <span>Contraseña</span>
        </button>
        <button aria-label="Cerrar sesión" onClick={() => db.auth.signOut({ scope: 'local' })}>
          <LogOut size={18} />
          <span>Salir</span>
        </button>
      </header>
      {security && (
        <Security
          close={(t) => {
            toggle(false)
            say(t || '')
          }}
        />
      )}
      {edit ? (
        <Edit original={edit} done={done} />
      ) : (
        <main className="workspace">
          <div className="title">
            <h1>Catálogo</h1>
            <button className="action" onClick={() => select(blank)}>
              <Plus size={17} />
              Nuevo producto
            </button>
          </div>
          <p>
            {rows.length} productos · {rows.filter((p) => p.publicado).length} publicados ·{' '}
            {rows.filter((p) => !p.publicado).length} borradores
          </p>
          {initial && (
            <p className="message">
              Para proteger la tienda, cambia la contraseña inicial.{' '}
              <button className="change" onClick={() => toggle(true)}>
                Cambiar contraseña
              </button>
            </p>
          )}
          {message && (
            <p className="message" role="status">
              {message}
            </p>
          )}
          <div className="filter">
            <label>
              <Search size={17} />
              <input
                placeholder="Buscar joya"
                type="search"
                aria-label="Buscar joya"
                value={term}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <select aria-label="Categoría" value={scope} onChange={(e) => filter(e.target.value)}>
              <option value="">Todas</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <button
              onClick={() => {
                say('')
                reload()
              }}
            >
              Actualizar
            </button>
          </div>
          <div className="list">
            <div className="row labels">
              <span>Producto</span>
              <span>Categoría</span>
              <span>Precio (COP)</span>
              <span>Estado</span>
            </div>
            {busy ? (
              <p>Actualizando…</p>
            ) : !found.length ? (
              <p>No hay productos para mostrar.</p>
            ) : (
              found.map((p) => (
                <div className="row" key={p.id}>
                  <button
                    className="identity"
                    onClick={() => {
                      select(p)
                      window.scrollTo(0, 0)
                    }}
                  >
                    <img width="48" height="54" src={p.fotos[0]} alt="" />
                    {p.nombre}
                  </button>
                  <span>{p.categoria}</span>
                  <span>{p.precio ? price(p.precio) : 'Por cotizar'}</span>
                  <span>
                    {!p.publicado ? 'Borrador' : p.agotado ? 'Agotado' : 'Publicado'}
                    {p.destacado && ' · Destacado'}
                  </span>
                  <div>
                    {p.publicado && (
                      <a
                        href={productUrl(p)}
                        target="_blank"
                        rel="noreferrer"
                        className="icon"
                        aria-label={'Ver ' + p.nombre}
                      >
                        <ArrowUpRight size={17} />
                      </a>
                    )}
                    <button
                      className="icon"
                      aria-label={'Editar ' + p.nombre}
                      onClick={() => {
                        select(p)
                        window.scrollTo(0, 0)
                      }}
                    >
                      <Pencil size={17} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </main>
      )}
    </>
  )
}
