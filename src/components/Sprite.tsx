/* Item sprites. Every icon is a plain file in public/sprites (extracted from the old
 * dataset's inline CSS + the wiki for patch 1.17); characters with a walk cycle play it on hover. */
import { useEffect, useState } from 'react'
import gifs from '../data/gifs.json'
import type { Item } from '../lib/types'

const BASE = import.meta.env.BASE_URL

export function spriteUrl(icon: string | null | undefined): string | undefined {
  return icon ? `${BASE}sprites/${icon}` : undefined
}

export function gifUrl(id: string): string {
  return `${BASE}characters/${id}.gif`
}

export type SpriteMode = 'square' | 'natural' | 'contain'

interface SpriteProps {
  item: Item
  size?: number
  className?: string
  /** Play the character's walk animation (only characters that have one). */
  animate?: boolean
  mode?: SpriteMode
}

export function Sprite({ item, size = 40, className = '', animate = false, mode = 'square' }: SpriteProps) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [item.icon])

  const hasGif = animate && item.kind === 'character' && Boolean((gifs as Record<string, boolean>)[item.id])
  const src = hasGif ? gifUrl(item.id) : failed ? undefined : spriteUrl(item.icon)

  if (!src) {
    const style = mode === 'square' ? { width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.36)) } : { height: size, width: size }
    return (
      <span className={`sprite sprite-missing ${className}`} style={style} aria-hidden="true">
        {item.name.slice(0, 2)}
      </span>
    )
  }

  if (mode === 'natural') {
    return <img src={src} alt="" draggable={false} className={`sprite sprite-natural ${className}`} style={{ height: size }} onError={() => setFailed(true)} />
  }
  if (mode === 'contain') {
    return <img src={src} alt="" draggable={false} className={`sprite sprite-contain ${className}`} style={{ width: size, height: size }} onError={() => setFailed(true)} />
  }
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      draggable={false}
      loading="lazy"
      decoding="async"
      className={`sprite ${className}`}
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  )
}
