/* localStorage persistence: the working draft, the saved-build library and settings. */
import type { BuildState, DlcId } from './types'

const PREFIX = 'vsp.v1.'

const KEYS = {
  draft: PREFIX + 'draft',
  saved: PREFIX + 'saved',
  settings: PREFIX + 'settings',
} as const

export interface SavedBuild {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  build: BuildState
}

export interface Settings {
  /** DLC content visible in the picker. The base game is always on. */
  dlcs: Record<string, boolean>
}

export const DEFAULT_SETTINGS: Settings = {
  dlcs: {
    base: true,
    moonspell: true,
    foscari: true,
    emergency: true,
    operationguns: true,
    castlevania: true,
    emerald: true,
    antechamber: true,
    bloodmoon: true,
  },
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* Storage can be full or blocked (private mode); the app still works in memory. */
  }
}

/* ---- draft ---- */

export function loadDraft(): Partial<BuildState> | null {
  return readJson<Partial<BuildState> | null>(KEYS.draft, null)
}

export function saveDraft(build: BuildState): void {
  writeJson(KEYS.draft, build)
}

/* ---- saved builds ---- */

export function loadSaved(): SavedBuild[] {
  const list = readJson<unknown>(KEYS.saved, [])
  if (!Array.isArray(list)) return []
  return list.filter(
    (entry): entry is SavedBuild =>
      Boolean(entry) && typeof entry === 'object' && typeof (entry as SavedBuild).id === 'string' && typeof (entry as SavedBuild).name === 'string',
  )
}

export function persistSaved(list: SavedBuild[]): void {
  writeJson(KEYS.saved, list)
}

export function newSavedId(): string {
  return `b_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

/* ---- settings ---- */

export function loadSettings(): Settings {
  const stored = readJson<Partial<Settings>>(KEYS.settings, {})
  return { dlcs: { ...DEFAULT_SETTINGS.dlcs, ...(stored.dlcs ?? {}) } }
}

export function persistSettings(settings: Settings): void {
  writeJson(KEYS.settings, settings)
}

export function isDlcEnabled(settings: Settings, dlc: DlcId): boolean {
  if (dlc === 'base') return true
  return settings.dlcs[dlc] !== false
}

/* ---- export / import ---- */

export interface ExportPayload {
  app: 'vs-build-planner'
  version: 1
  exportedAt: string
  builds: Array<{ name: string; build: BuildState }>
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
