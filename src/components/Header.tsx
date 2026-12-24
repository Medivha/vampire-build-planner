/* Top bar: brand, main navigation, DLC visibility filter, copy-link and save. */
import { useEffect, useRef, useState } from 'react'
import { useApp } from '../state/AppState'
import { Icon } from './icons'

interface HeaderProps {
  onSave: () => void
}

export function Header({ onSave }: HeaderProps) {
  const { index, screen, setScreen, saved, shareUrl, pushToast, settings, toggleDlc, updateSettings } = useApp()
  const [dlcOpen, setDlcOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!dlcOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDlcOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dlcOpen])

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      pushToast('Share link copied — anyone who opens it sees this exact build.', 'good')
    } catch {
      const area = document.createElement('textarea')
      area.value = shareUrl
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      let ok = false
      try {
        ok = document.execCommand('copy')
      } catch {
        ok = false
      }
      area.remove()
      pushToast(ok ? 'Share link copied.' : 'Could not copy automatically — copy the address bar URL instead.', ok ? 'good' : 'warn')
    }
  }

  const setAll = (value: boolean) => {
    const dlcs: Record<string, boolean> = {}
    for (const dlc of index.data.dlcs) dlcs[dlc.id] = value
    updateSettings({ ...settings, dlcs })
  }

  const enabledCount = index.data.dlcs.filter((dlc) => dlc.id !== 'base' && settings.dlcs[dlc.id] !== false).length
  const totalDlcs = index.data.dlcs.length - 1

  return (
    <header className="topbar">
      <button type="button" className="brand" onClick={() => setScreen('planner')} aria-label="VS Build Planner — open the planner">
        <img className="brand-mark" src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={34} height={34} />
        <span className="brand-text">
          <span className="brand-title">VS Build Planner</span>
          <span className="brand-sub">
            Vampire Survivors · Patch {index.data.meta.patch} “{index.data.meta.patchName}”
          </span>
        </span>
      </button>

      <nav className="topnav" aria-label="Main">
        <button type="button" className={`topnav-btn ${screen === 'planner' ? 'is-active' : ''}`} onClick={() => setScreen('planner')} aria-current={screen === 'planner' ? 'page' : undefined}>
          <Icon name="grid" size={15} />
          <span>Planner</span>
        </button>
        <button type="button" className={`topnav-btn ${screen === 'strategies' ? 'is-active' : ''}`} onClick={() => setScreen('strategies')} aria-current={screen === 'strategies' ? 'page' : undefined}>
          <Icon name="book" size={15} />
          <span>Strategies</span>
        </button>
        <button type="button" className={`topnav-btn ${screen === 'saved' ? 'is-active' : ''}`} onClick={() => setScreen('saved')} aria-current={screen === 'saved' ? 'page' : undefined}>
          <Icon name="bookmark" size={15} />
          <span>Saved builds</span>
          {saved.length > 0 ? <span className="nav-badge">{saved.length}</span> : null}
        </button>
      </nav>

      <div className="topbar-actions">
        <div className="popover-wrap">
          <button type="button" className={`btn btn-ghost dlc-btn ${dlcOpen ? 'is-open' : ''}`} onClick={() => setDlcOpen((v) => !v)} aria-expanded={dlcOpen} aria-haspopup="dialog" title="Choose which content packs appear in the picker">
            <Icon name="sliders" size={15} />
            <span className="btn-label-wide">DLC</span>
            <span className="dlc-dots" aria-hidden="true">
              {index.data.dlcs
                .filter((dlc) => dlc.id !== 'base')
                .map((dlc) => (
                  <i key={dlc.id} style={{ background: dlc.color, opacity: settings.dlcs[dlc.id] === false ? 0.2 : 1 }} />
                ))}
            </span>
            <span className="dlc-count">
              {enabledCount}/{totalDlcs}
            </span>
          </button>
          {dlcOpen ? (
            <>
              <div className="popover-scrim" onClick={() => setDlcOpen(false)} />
              <div className="popover dlc-popover" ref={popoverRef} role="dialog" aria-label="Content packs">
                <div className="popover-head">
                  <h4>Content packs</h4>
                  <button type="button" className="slot-x" onClick={() => setDlcOpen(false)} aria-label="Close">
                    <Icon name="x" size={12} />
                  </button>
                </div>
                <p className="popover-sub">Turn off DLC you don’t own — its items disappear from the picker. Saved builds and strategies are left untouched.</p>
                <div className="dlc-list">
                  <div className="dlc-row dlc-row-base">
                    <span className="dlc-dot" style={{ background: index.data.dlcs[0]?.color }} />
                    <span className="dlc-name">Base game</span>
                    <span className="dlc-always">always on</span>
                  </div>
                  {index.data.dlcs
                    .filter((dlc) => dlc.id !== 'base')
                    .map((dlc) => {
                      const on = settings.dlcs[dlc.id] !== false
                      return (
                        <button key={dlc.id} type="button" className={`dlc-row ${on ? 'is-on' : ''}`} role="switch" aria-checked={on} onClick={() => toggleDlc(dlc.id)}>
                          <span className="dlc-dot" style={{ background: dlc.color }} />
                          <span className="dlc-name">{dlc.name}</span>
                          <span className="dlc-year">{dlc.released.slice(0, 4)}</span>
                          <span className={`switch ${on ? 'is-on' : ''}`} aria-hidden="true">
                            <i />
                          </span>
                        </button>
                      )
                    })}
                </div>
                <div className="dlc-quick">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAll(true)}>
                    Enable all
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAll(false)}>
                    Base game only
                  </button>
                </div>
              </div>
            </>
          ) : null}
        </div>

        <button type="button" className="btn btn-ghost" onClick={copyLink} title="Copy a link that reopens this exact build">
          <Icon name="link" size={15} />
          <span className="btn-label-wide">Copy link</span>
        </button>
        <button type="button" className="btn btn-gold" onClick={onSave} title="Save this build in your local library">
          <Icon name="bookmark" size={15} />
          <span>Save build</span>
        </button>
      </div>
    </header>
  )
}
