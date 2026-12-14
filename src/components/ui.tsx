import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { Star, X } from 'lucide-react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`surface ${className}`}>{children}</section>
}

export function CardHeader({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center gap-2 border-b border-edge px-4 py-2.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
      {children}
      {right ? <div className="ml-auto normal-case tracking-normal">{right}</div> : null}
    </div>
  )
}

export function Button({ className = '', children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...props} className={`btn-ghost ${className}`}>
      {children}
    </button>
  )
}

export function Stars({ valor, size = 14 }: { valor: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${valor} de 3 estrelas`}>
      {[1, 2, 3].map((i) => (
        <Star
          key={i}
          size={size}
          aria-hidden="true"
          className={i <= valor ? 'fill-brass-400 text-brass-400' : 'text-edge-soft'}
        />
      ))}
    </span>
  )
}

export function Difficulty({ nivel }: { nivel: number }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Dificuldade ${nivel} de 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`h-1.5 w-1.5 rounded-full ${i <= nivel ? 'bg-brass-400' : 'bg-edge-soft'}`} />
      ))}
    </span>
  )
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  wide?: boolean
}) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', aoTeclar)
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', aoTeclar)
      document.body.style.overflow = anterior
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-edge bg-ink-700 shadow-2xl sm:rounded-3xl ${
          wide ? 'max-w-3xl' : 'max-w-xl'
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-edge px-5 py-4">
          <h2 id="modal-title" className="text-lg font-extrabold leading-tight text-slate-50">
            {title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-ink-600 hover:text-slate-100"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="px-5 py-4 text-sm text-slate-300">{children}</div>
      </div>
    </div>
  )
}

export function ProgressBar({ valor, max, label }: { valor: number; max: number; label?: string }) {
  const pct = max === 0 ? 0 : Math.min(100, Math.round((valor / max) * 100))
  return (
    <div>
      {label ? (
        <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-slate-400">
          <span>{label}</span>
          <span>
            {valor}/{max}
          </span>
        </div>
      ) : null}
      <div className="h-2 overflow-hidden rounded-full bg-ink-600" role="progressbar" aria-valuenow={valor} aria-valuemin={0} aria-valuemax={max}>
        <div className="h-full rounded-full bg-gradient-to-r from-brass-500 to-brass-300 transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function GitHubIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-2.1c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.68 1.25 3.34.95.1-.74.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.19-1.49 3.15-1.18 3.15-1.18.62 1.58.23 2.75.11 3.04.73.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.35.78 1.05.78 2.12v3.14c0 .3.21.66.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  )
}
