import { useEffect, useState } from 'react'
import { AppProvider, useApp } from './state/AppState'
import { Header } from './components/Header'
import { SaveDialog } from './components/SaveDialog'
import { Toasts } from './components/Toasts'
import { Planner } from './screens/Planner'
import { Strategies } from './screens/Strategies'
import { SavedBuilds } from './screens/SavedBuilds'

function Shell() {
  const { screen, setScreen } = useApp()
  const [saveOpen, setSaveOpen] = useState(false)

  /* Ctrl/Cmd+S opens the save dialog instead of saving the page. */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        setSaveOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /* Global shortcuts: 1/2/3 switch screens when not typing. */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key === '1') setScreen('planner')
      else if (event.key === '2') setScreen('strategies')
      else if (event.key === '3') setScreen('saved')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setScreen])

  return (
    <div className="app">
      <Header onSave={() => setSaveOpen(true)} />
      <div className={`app-body ${screen === 'planner' ? 'app-body-planner' : ''}`}>
        {screen === 'planner' ? <Planner /> : null}
        {screen === 'strategies' ? <Strategies /> : null}
        {screen === 'saved' ? <SavedBuilds /> : null}
      </div>
      {saveOpen ? <SaveDialog onClose={() => setSaveOpen(false)} /> : null}
      <Toasts />
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  )
}
