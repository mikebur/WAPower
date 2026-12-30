'use client'
import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, History } from 'lucide-react'
import ReadingControls from '../ReadingControls'

export default function ArchiveFrame({ children }: { children: ReactNode }) {
  const [size, setSize] = useState(1)
  const [contrast, setContrast] = useState(false)
  // Keep only explicit reading preferences across document navigations in this tab.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('ekc-reading')
      if (saved && /^[012][01]$/.test(saved)) {
        setSize(Number(saved[0]))
        setContrast(saved[1] === '1')
      }
    } catch {
      /* The archive also works with browser storage blocked. */
    }
  }, [])
  function change(s: number, c: boolean) {
    setSize(s)
    setContrast(c)
    try {
      sessionStorage.setItem('ekc-reading', String(s) + Number(c))
    } catch {}
  }
  return (
    <div className={'hub ekc' + (contrast ? ' contrast' : '')}>
      <div className="forest" aria-hidden="true" />
      <header className="ek-top glass">
        <a href="/" className="ek-home">
          <ArrowLeft size={18} />
          WA Power Accountability
        </a>
        <ReadingControls
          fontSize={size}
          setFontSize={(s) => change(s, contrast)}
          contrast={contrast}
          setContrast={(c) => change(size, c)}
        />
      </header>
      <main className="ek-main">
        <aside className="ek-note glass">
          <History size={22} aria-hidden="true" />
          <p>
            <strong>Historical archive.</strong> The Wayback Machine captured the Yes to East King County PUD
            campaign site (ekc-pud.org) between November 2019 and December 2022. WAPower preserves this
            snapshot for public historical reference. Petitions, donations and newsletter signups are
            inactive.
          </p>
        </aside>
        {children}
      </main>
    </div>
  )
}
