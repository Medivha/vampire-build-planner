/* Toast notifications (validation messages, save confirmations, …). */
import { createPortal } from 'react-dom'
import { useApp } from '../state/AppState'
import { Icon } from './icons'

export function Toasts() {
  const { toasts } = useApp()
  if (toasts.length === 0) return null
  return createPortal(
    <div className="toasts" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.tone}`}>
          <Icon name={toast.tone === 'good' ? 'check' : toast.tone === 'warn' ? 'alert' : 'info'} size={14} />
          <span>{toast.text}</span>
        </div>
      ))}
    </div>,
    document.body,
  )
}
