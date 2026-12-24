/* Floating info card shown on hover/focus of a tile, slot, chip or recipe row.
 * The card is portalled to <body>, follows the anchor's position, flips to stay in the
 * viewport and never intercepts pointer events. */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface HoverCardProps {
  /** Called lazily every time the card renders while open. */
  render: () => ReactNode
  children: ReactNode
  className?: string
  onHoverChange?: (hovered: boolean) => void
  /** Hover delay in ms before the card appears. */
  delay?: number
  as?: 'div' | 'span'
}

export function HoverCard({ render, children, className, onHoverChange, delay = 140, as = 'div' }: HoverCardProps) {
  const [open, setOpen] = useState(false)
  const anchorRef = useRef<HTMLDivElement & HTMLSpanElement>(null)
  const timer = useRef<number | undefined>(undefined)
  const openRef = useRef(false)
  const hoverCb = useRef(onHoverChange)
  hoverCb.current = onHoverChange

  const setHover = useCallback((next: boolean) => {
    if (openRef.current === next) return
    openRef.current = next
    hoverCb.current?.(next)
  }, [])

  const scheduleOpen = useCallback(() => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setOpen(true)
      setHover(true)
    }, delay)
  }, [delay, setHover])

  const cancel = useCallback(() => {
    window.clearTimeout(timer.current)
    setOpen(false)
    setHover(false)
  }, [setHover])

  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      setHover(false)
    },
    [setHover],
  )

  /* Hide while scrolling inside a panel: the anchor moved, a pinned card would drift. */
  useEffect(() => {
    if (!open) return
    const onScroll = (event: Event) => {
      const target = event.target
      if (target instanceof Node && anchorRef.current && target.contains(anchorRef.current)) return
      cancel()
    }
    window.addEventListener('scroll', onScroll, true)
    return () => window.removeEventListener('scroll', onScroll, true)
  }, [open, cancel])

  const Tag = as
  return (
    <Tag
      ref={anchorRef as never}
      className={`hovercard-anchor ${className ?? ''}`}
      onMouseEnter={scheduleOpen}
      onMouseLeave={cancel}
      onFocus={scheduleOpen}
      onBlur={cancel}
    >
      {children}
      {open && anchorRef.current ? createPortal(<TooltipLayer anchor={anchorRef.current}>{render()}</TooltipLayer>, document.body) : null}
    </Tag>
  )
}

interface TooltipLayerProps {
  anchor: HTMLElement
  children: ReactNode
}

function TooltipLayer({ anchor, children }: TooltipLayerProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number; width: number } | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const a = anchor.getBoundingClientRect()
    const t = el.getBoundingClientRect()
    const gap = 10
    const pad = 8
    let left = a.right + gap
    let placement: 'side' | 'above' | 'below' = 'side'
    if (left + t.width > window.innerWidth - pad) {
      const flipped = a.left - gap - t.width
      if (flipped >= pad) left = flipped
      else {
        left = Math.max(pad, Math.min(window.innerWidth - t.width - pad, a.left + a.width / 2 - t.width / 2))
        placement = 'above'
      }
    }
    let top: number
    if (placement === 'above') {
      top = a.top - gap - t.height
      if (top < pad) top = Math.min(window.innerHeight - t.height - pad, a.bottom + gap)
    } else {
      top = a.top + a.height / 2 - t.height / 2
      if (top + t.height > window.innerHeight - pad) top = window.innerHeight - t.height - pad
      if (top < pad) top = pad
    }
    left = Math.round(left)
    top = Math.round(top)
    setPos((prev) => (prev && prev.left === left && prev.top === top && prev.width === Math.round(t.width) ? prev : { left, top, width: Math.round(t.width) }))
  })

  const style: CSSProperties = pos
    ? { position: 'fixed', left: pos.left, top: pos.top, visibility: 'visible', maxWidth: 340 }
    : { position: 'fixed', left: 0, top: 0, visibility: 'hidden', maxWidth: 340 }

  return (
    <div ref={ref} className="tooltip" style={style} role="tooltip">
      {children}
    </div>
  )
}
