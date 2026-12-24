/* A single item tile for the picker grid. */
import { HoverCard } from './HoverCard'
import { Sprite } from './Sprite'
import { ItemCard } from './ItemCard'
import { KIND_SHORT } from './ItemBits'
import { Icon } from './icons'
import { useApp } from '../state/AppState'
import type { FitReason } from '../lib/fits'
import type { Item } from '../lib/types'

export type TileState = 'normal' | 'selected' | 'fixed' | 'ready' | 'partial'

interface ItemTileProps {
  item: Item
  state?: TileState
  onClick?: (item: Item) => void
  showKind?: boolean
  dimmed?: boolean
  /** Set while "Fits my build" is on: the reasons this item is shown (caption + hover card). */
  why?: FitReason[]
  /** A small one-line rule caption shown under the name (e.g. "+ Hollow Heart" for an evolution). */
  sub?: { text: string; tone: 'gold' | 'green'; full?: string }
}

export function ItemTile({ item, state = 'normal', onClick, showKind = false, dimmed = false, why, sub }: ItemTileProps) {
  const { hoverId, setHoverId, related } = useApp()
  const isHovered = hoverId === item.id
  const isRelated = Boolean(hoverId) && !isHovered && related.has(item.id)
  const kindShort = KIND_SHORT[item.kind]
  const top = why && why.length > 0 ? why[0] : undefined

  const classes = [
    'tile',
    `tile-${item.kind}`,
    state !== 'normal' ? `is-${state}` : '',
    showKind && kindShort ? 'has-kind' : '',
    dimmed ? 'is-dimmed' : '',
    top ? 'has-why' : '',
    !top && sub ? 'has-sub' : '',
    isHovered ? 'is-hovered' : '',
    isRelated ? 'is-related' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <HoverCard
      className="tile-anchor"
      render={() => <ItemCard item={item} why={why} />}
      onHoverChange={(hovered) => {
        if (hovered) setHoverId(item.id)
        else if (hoverId === item.id) setHoverId(null)
      }}
    >
      <button
        type="button"
        className={classes}
        onClick={() => onClick?.(item)}
        aria-pressed={state === 'selected' || state === 'fixed'}
        aria-label={item.name}
      >
        <span className="tile-art">
          <Sprite item={item} size={item.kind === 'arcana' ? 46 : item.kind === 'stage' ? 56 : 48} mode={item.kind === 'arcana' ? 'natural' : item.kind === 'stage' ? 'contain' : 'square'} animate={isHovered} />
          {showKind && kindShort ? <span className={`tile-kind tile-kind-${item.kind}`}>{kindShort}</span> : null}
          {state === 'selected' ? (
            <span className="tile-badge tile-badge-check" aria-hidden="true">
              <Icon name="check" size={11} />
            </span>
          ) : null}
          {state === 'fixed' ? (
            <span className="tile-badge tile-badge-lock" aria-hidden="true">
              <Icon name="lock" size={10} />
            </span>
          ) : null}
          {state === 'ready' ? (
            <span className="tile-badge tile-badge-ready" aria-hidden="true">
              <Icon name="check" size={11} />
            </span>
          ) : null}
          {state === 'partial' ? (
            <span className="tile-badge tile-badge-partial" aria-hidden="true">
              <Icon name="plus" size={10} />
            </span>
          ) : null}
        </span>
        <span className="tile-name">{item.name}</span>
        {top ? (
          <span className={`tile-why tone-${top.tone}`}>{top.label}</span>
        ) : sub ? (
          <span className={`tile-need tile-need-${sub.tone}`} title={sub.full ?? sub.text}>
            {sub.text}
          </span>
        ) : null}
      </button>
    </HoverCard>
  )
}
