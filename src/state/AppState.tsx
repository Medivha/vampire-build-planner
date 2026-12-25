/* App-wide state: the dataset index, the current build (+ derived evaluation), settings,
 * the saved-build library, navigation, toasts and hover highlighting. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import rawDataset from '../data/dataset.json'
import rawGifs from '../data/gifs.json'
import rawStrategies from '../data/strategies.json'
import { createIndex, relatedIds, type DatasetIndex } from '../lib/dataset'
import { evaluate, type Evaluation } from '../lib/engine'
import { applyBuildAction, clampBuild, type BuildAction, type Notice } from '../lib/actions'
import { buildHasContent, buildShareUrl, decodeBuild, encodeBuild, sanitizeBuild } from '../lib/share'
import {
  loadDraft,
  loadSaved,
  loadSettings,
  newSavedId,
  persistSaved,
  persistSettings,
  saveDraft,
  type ExportPayload,
  type SavedBuild,
  type Settings,
} from '../lib/storage'
import type { BuildState, Dataset, Strategy } from '../lib/types'

export type Screen = 'planner' | 'strategies' | 'saved'
export type PickerTab = 'weapons' | 'passives' | 'arcanas' | 'characters' | 'stages'

export interface Toast {
  id: number
  text: string
  tone: Notice['tone']
}

const EMPTY_SET: Set<string> = new Set()

function emptyBuild(): BuildState {
  return { weapons: [], passives: [], arcanas: [] }
}

function initialBuild(index: DatasetIndex): BuildState {
  if (typeof window !== 'undefined') {
    const fromHash = decodeBuild(index, window.location.hash)
    if (fromHash && buildHasContent(fromHash)) return clampBuild(index, fromHash).build
  }
  const draft = loadDraft()
  return draft ? clampBuild(index, sanitizeBuild(index, draft)).build : emptyBuild()
}

export interface AppContextValue {
  index: DatasetIndex
  strategies: Strategy[]
  build: BuildState
  evaluation: Evaluation
  settings: Settings
  saved: SavedBuild[]
  currentSavedId?: string
  screen: Screen
  pickerTab: PickerTab
  toasts: Toast[]
  hoverId: string | null
  related: Set<string>
  shareUrl: string
  setScreen: (screen: Screen) => void
  setPickerTab: (tab: PickerTab) => void
  setHoverId: (id: string | null) => void
  act: (action: BuildAction) => void
  pushToast: (text: string, tone?: Notice['tone']) => void
  updateSettings: (next: Settings) => void
  toggleDlc: (dlcId: string) => void
  saveCurrentBuild: (name: string) => void
  deleteSaved: (id: string) => void
  renameSaved: (id: string, name: string) => void
  loadSavedBuild: (id: string) => void
  loadBuild: (build: BuildState, label?: string, note?: string) => void
  importBuilds: (entries: Array<{ name: string; build: unknown }>) => number
  exportPayload: () => ExportPayload
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const index = useMemo(() => createIndex(rawDataset as unknown as Dataset, rawGifs as Record<string, boolean>), [])
  const strategies = (rawStrategies as unknown as { strategies: Strategy[] }).strategies

  const [build, setBuildState] = useState<BuildState>(() => initialBuild(index))
  const [settings, setSettings] = useState<Settings>(() => loadSettings())
  const [saved, setSaved] = useState<SavedBuild[]>(() => loadSaved())
  const [currentSavedId, setCurrentSavedId] = useState<string | undefined>(undefined)
  const [screen, setScreen] = useState<Screen>(() => {
    if (typeof window === 'undefined') return 'planner'
    const tab = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('t')
    return tab === 'strategies' || tab === 'saved' ? tab : 'planner'
  })
  const [pickerTab, setPickerTab] = useState<PickerTab>('weapons')
  const [toasts, setToasts] = useState<Toast[]>([])
  const [hoverId, setHoverId] = useState<string | null>(null)

  const buildRef = useRef(build)
  buildRef.current = build
  const toastCounter = useRef(0)
  const lastHash = useRef<string>('')

  const pushToast = useCallback((text: string, tone: Notice['tone'] = 'info') => {
    const id = ++toastCounter.current
    setToasts((list) => [...list.slice(-2), { id, text, tone }])
    window.setTimeout(() => {
      setToasts((list) => list.filter((toast) => toast.id !== id))
    }, 3600)
  }, [])

  const commitBuild = useCallback((next: BuildState) => {
    buildRef.current = next
    setBuildState(next)
  }, [])

  const act = useCallback(
    (action: BuildAction) => {
      const result = applyBuildAction(index, buildRef.current, action)
      if (result.build !== buildRef.current) commitBuild(result.build)
      if (result.notice) pushToast(result.notice.text, result.notice.tone)
    },
    [index, commitBuild, pushToast],
  )

  /* Draft + URL hash follow every change. */
  useEffect(() => {
    saveDraft(build)
    const hash = buildHasContent(build) ? `#${encodeBuild(build)}` : ''
    lastHash.current = hash
    const target = hash || `${window.location.pathname}${window.location.search}`
    if (window.location.hash !== hash) window.history.replaceState(null, '', target)
  }, [build])

  /* Manual hash edits / back-forward through shared links. */
  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === lastHash.current) return
      const decoded = decodeBuild(index, window.location.hash)
      if (!decoded) return
      lastHash.current = window.location.hash
      commitBuild(clampBuild(index, decoded).build)
      setCurrentSavedId(undefined)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [index, commitBuild])

  const evaluation = useMemo(() => evaluate(index, build), [index, build])
  const related = useMemo(() => (hoverId ? relatedIds(index, hoverId) : EMPTY_SET), [index, hoverId])

  const updateSettings = useCallback((next: Settings) => {
    setSettings(next)
    persistSettings(next)
  }, [])

  const toggleDlc = useCallback(
    (dlcId: string) => {
      setSettings((prev) => {
        const next: Settings = { ...prev, dlcs: { ...prev.dlcs, [dlcId]: prev.dlcs[dlcId] === false } }
        persistSettings(next)
        return next
      })
    },
    [],
  )

  const commitSaved = useCallback((next: SavedBuild[]) => {
    setSaved(next)
    persistSaved(next)
  }, [])

  const saveCurrentBuild = useCallback(
    (name: string) => {
      const trimmed = name.trim() || 'Untitled build'
      const now = Date.now()
      const current = buildRef.current
      const existing = saved.find((entry) => entry.id === currentSavedId)
      if (existing) {
        commitSaved(saved.map((entry) => (entry.id === existing.id ? { ...entry, name: trimmed, build: current, updatedAt: now } : entry)))
        pushToast(`Saved “${trimmed}”.`, 'good')
        return
      }
      const entry: SavedBuild = { id: newSavedId(), name: trimmed, createdAt: now, updatedAt: now, build: current }
      commitSaved([entry, ...saved])
      setCurrentSavedId(entry.id)
      pushToast(`Saved “${trimmed}” to your library.`, 'good')
    },
    [saved, currentSavedId, commitSaved, pushToast],
  )

  const deleteSaved = useCallback(
    (id: string) => {
      const entry = saved.find((item) => item.id === id)
      commitSaved(saved.filter((item) => item.id !== id))
      if (currentSavedId === id) setCurrentSavedId(undefined)
      if (entry) pushToast(`Deleted “${entry.name}”.`)
    },
    [saved, currentSavedId, commitSaved, pushToast],
  )

  const renameSaved = useCallback(
    (id: string, name: string) => {
      const trimmed = name.trim()
      if (!trimmed) return
      commitSaved(saved.map((entry) => (entry.id === id ? { ...entry, name: trimmed, updatedAt: Date.now() } : entry)))
    },
    [saved, commitSaved],
  )

  const loadSavedBuild = useCallback(
    (id: string) => {
      const entry = saved.find((item) => item.id === id)
      if (!entry) return
      commitBuild(clampBuild(index, sanitizeBuild(index, entry.build)).build)
      setCurrentSavedId(id)
      setScreen('planner')
      pushToast(`Loaded “${entry.name}”.`, 'good')
    },
    [saved, index, commitBuild, pushToast],
  )

  const loadBuild = useCallback(
    (raw: BuildState, label?: string, note?: string) => {
      const clean = clampBuild(index, sanitizeBuild(index, raw)).build
      commitBuild(clean)
      setCurrentSavedId(undefined)
      setScreen('planner')
      pushToast(`${label ? `Loaded ${label}.` : 'Build loaded.'}${note ? ` ${note}` : ''}`, 'good')
    },
    [index, commitBuild, pushToast],
  )

  const importBuilds = useCallback(
    (entries: Array<{ name: string; build: unknown }>) => {
      const now = Date.now()
      const incoming: SavedBuild[] = entries
        .filter((entry) => entry && typeof entry.name === 'string')
        .map((entry, i) => {
          const clean = clampBuild(index, sanitizeBuild(index, entry.build)).build
          return { id: newSavedId() + i.toString(36), name: entry.name.trim() || 'Imported build', createdAt: now, updatedAt: now, build: clean }
        })
        .filter((entry) => buildHasContent(entry.build))
      if (incoming.length > 0) {
        commitSaved([...incoming, ...saved])
        pushToast(`Imported ${incoming.length} build${incoming.length > 1 ? 's' : ''}.`, 'good')
      } else {
        pushToast('No usable builds found in that file.', 'warn')
      }
      return incoming.length
    },
    [index, saved, commitSaved, pushToast],
  )

  const exportPayload = useCallback(
    (): ExportPayload => ({
      app: 'vs-build-planner',
      version: 1,
      exportedAt: new Date().toISOString(),
      builds: saved.map((entry) => ({ name: entry.name, build: entry.build })),
    }),
    [saved],
  )

  const shareUrl = useMemo(() => (typeof window === 'undefined' ? '' : buildShareUrl(build)), [build])

  const value: AppContextValue = {
    index,
    strategies,
    build,
    evaluation,
    settings,
    saved,
    currentSavedId,
    screen,
    pickerTab,
    toasts,
    hoverId,
    related,
    shareUrl,
    setScreen,
    setPickerTab,
    setHoverId,
    act,
    pushToast,
    updateSettings,
    toggleDlc,
    saveCurrentBuild,
    deleteSaved,
    renameSaved,
    loadSavedBuild,
    loadBuild,
    importBuilds,
    exportPayload,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside <AppProvider>')
  return context
}
