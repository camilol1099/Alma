import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cormorant-garamond/latin-500.css'
import './common.css'
import { panelHost } from '../lib/config'
const panel =
  location.hostname === panelHost ||
  location.hostname.startsWith('admin.') ||
  /^\/admin\/?$/.test(location.pathname)
if (panel) {
  document.title = 'Administración · Alma 18 Kilates'
  const meta = document.createElement('meta')
  meta.name = 'robots'
  meta.content = 'noindex,nofollow'
  document.head.appendChild(meta)
}
const { default: Page } = await (panel ? import('./Admin') : import('./Store'))
createRoot(document.getElementById('root')).render(<Page />)
