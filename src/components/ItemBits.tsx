/* Small shared presentational atoms for item kinds and DLC badges. */
import { useApp } from '../state/AppState'
import type { DlcId, ItemKind } from '../lib/types'

export const KIND_LABEL: Record<ItemKind, string> = {
  weapon: 'Weapon',
  evolution: 'Evolution',
  union: 'Union',
  gift: 'Gift',
  morph: 'Morph',
  passive: 'Passive',
  arcana: 'Arcana',
  character: 'Character',
  stage: 'Stage',
  counterpart: 'Alternate form',
}

/** Short labels for the corner ribbons on result tiles. */
export const KIND_SHORT: Partial<Record<ItemKind, string>> = {
  evolution: 'EVO',
  union: 'UNION',
  gift: 'GIFT',
  morph: 'MORPH',
}

export function dlcColor(dlcId: DlcId, dlcs: Array<{ id: string; color: string }>): string {
  return dlcs.find((d) => d.id === dlcId)?.color ?? '#d8b25e'
}

export function DlcChip({ dlc }: { dlc: DlcId }) {
  const { index } = useApp()
  const info = index.data.dlcs.find((d) => d.id === dlc)
  if (!info) return null
  return (
    <span className="dlc-chip" style={{ ['--dlc' as string]: info.color }}>
      <i aria-hidden="true" />
      {info.short}
    </span>
  )
}

export function KindChip({ kind }: { kind: ItemKind }) {
  return <span className={`kind-chip kind-chip-${kind}`}>{KIND_LABEL[kind]}</span>
}
