/* Inline stroke icons (24x24 grid) so the UI needs no icon font or emoji. */
import type { CSSProperties, ReactNode } from 'react'

const P = (d: string) => <path d={d} />

const PATHS: Record<string, ReactNode> = {
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      {P('M16.5 16.5 21 21')}
    </>
  ),
  x: P('M6 6l12 12M18 6 6 18'),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      {P('M8 11V8a4 4 0 0 1 8 0v3')}
    </>
  ),
  plus: P('M12 5v14M5 12h14'),
  check: P('M5 12.5l4.5 4.5L19 7.5'),
  link: (
    <>
      {P('M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1.5 1.5')}
      {P('M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1.5-1.5')}
    </>
  ),
  bookmark: P('M6 4h12v17l-6-4-6 4z'),
  trash: (
    <>
      {P('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13')}
      {P('M10 11v6M14 11v6')}
    </>
  ),
  pencil: (
    <>
      {P('M4 20l4-1L19 8l-3-3L5 16z')}
      {P('M14 6l3 3')}
    </>
  ),
  chevronDown: P('M6 9l6 6 6-6'),
  chevronRight: P('M9 6l6 6-6 6'),
  arrowRight: P('M5 12h14M13 6l6 6-6 6'),
  sparkles: (
    <>
      {P('M11 3l1.7 4.8L17.5 9.5l-4.8 1.7L11 16l-1.7-4.8L4.5 9.5l4.8-1.7z')}
      {P('M18.5 14.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z')}
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      {P('M12 11v5M12 8h.01')}
    </>
  ),
  alert: (
    <>
      {P('M12 4 2.8 19.5h18.4z')}
      {P('M12 10v4.5M12 17.3h.01')}
    </>
  ),
  external: P('M14 5h5v5M19 5l-8 8M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5'),
  download: P('M12 4v11M7 11l5 5 5-5M5 20h14'),
  upload: P('M12 16V5M7 9l5-5 5 5M5 20h14'),
  sliders: (
    <>
      {P('M4 7h9M17 7h3M4 17h3M11 17h9')}
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </>
  ),
  cards: (
    <>
      <rect x="3" y="7" width="12" height="13" rx="2" />
      {P('M8 7V5.5A1.5 1.5 0 0 1 9.5 4h9A1.5 1.5 0 0 1 20 5.5v10a1.5 1.5 0 0 1-1.5 1.5H15')}
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      {P('M5 15V5a1 1 0 0 1 1-1h10')}
    </>
  ),
  reset: P('M4 10a8 8 0 1 1 2.3 6M4 10V5M4 10h5'),
  book: (
    <>
      {P('M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z')}
      {P('M8 7h7M8 11h7')}
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      {P('M12 7v5l3.5 2')}
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      {P('M4.5 20a7.5 7.5 0 0 1 15 0')}
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      {P('M2.5 20a6.5 6.5 0 0 1 13 0')}
      {P('M16 4.8a3.5 3.5 0 0 1 0 6.4M17.5 14.3a6.5 6.5 0 0 1 4 5.7')}
    </>
  ),
  map: (
    <>
      {P('M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14')}
    </>
  ),
  wand: (
    <>
      {P('M4 20 15 9M13 5l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 11l.7 1.3L21 13l-1.3.7L19 15l-.7-1.3L17 13l1.3-.7z')}
    </>
  ),
}

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 16, className, style }: { name: IconName; size?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg
      className={`icon ${className ?? ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={style}
    >
      {PATHS[name]}
    </svg>
  )
}
