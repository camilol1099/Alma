import { endpoint, publicKey } from '../lib/config.js'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  if (req.method !== 'GET') return res.status(405).end()
  if (!process.env.CRON_SECRET || req.headers.authorization !== 'Bearer ' + process.env.CRON_SECRET)
    return res.status(401).end()
  try {
    const result = await fetch(endpoint + '/rest/v1/alma_productos?select=id&limit=1', {
      headers: { apikey: publicKey },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    })
    if (result.ok && Array.isArray(await result.json()))
      return res.status(200).json({ catalogo: 'ok', fecha: new Date().toISOString() })
  } catch {
    /* Reportar un fallo sin exponer detalles de Supabase. */
  }
  return res.status(503).json({ catalogo: 'sin respuesta' })
}
