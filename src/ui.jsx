import React, { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
export function Brand() {
  return (
    <span className="brand">
      <img src="/simbolo.webp" width="48" height="54" alt="" />
      <span>
        ALMA<small>18 KILATES</small>
      </span>
    </span>
  )
}
export function WA({ size = 22 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 1a10.9 10.9 0 0 0-9.5 16.26L1 23l5.88-1.53A10.94 10.94 0 1 0 12 1Zm0 1.85a9.1 9.1 0 1 1-4.57 16.96l-.33-.2-3.5.92.93-3.4-.22-.36A9.1 9.1 0 0 1 12 2.85Zm-4.18 4c-.3 0-.54.14-.72.34-.28.3-1 1-1 2.42s1.02 2.74 1.17 2.94c.15.19 2 3.1 4.97 4.26 2.46.96 2.96.73 3.5.68.53-.05 1.72-.71 1.97-1.39.24-.68.24-1.26.17-1.38-.07-.13-.27-.2-.56-.34l-2.02-.96c-.28-.1-.48-.15-.67.14-.2.3-.77.96-.94 1.15-.17.2-.34.22-.63.08-.29-.15-1.22-.46-2.32-1.44a8.9 8.9 0 0 1-1.61-2c-.17-.3.06-.45.21-.6.13-.13.29-.34.43-.51.15-.17.19-.29.29-.48.1-.2.05-.37-.02-.51L9.15 7.2c-.22-.46-.44-.37-.62-.37Z" />
    </svg>
  )
}
export function Modal({ name, onClose, children, kind = 'drawer' }) {
  const ref = useRef()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    const saved = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = saved
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={kind}
      aria-label={name}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="modal-inner">
        <button type="button" aria-label="Cerrar" className="close icon" onClick={onClose}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}
