'use client'

import { useState, type ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import ReadingControls from '../ReadingControls'

export default function Reader({ children }: { children: ReactNode }) {
  const [fontSize, setFontSize] = useState(1)
  const [contrast, setContrast] = useState(false)
  return (
    <div className={'hub utc' + (contrast ? ' contrast' : '') + (fontSize === 2 ? ' enlarged' : '')}>
      <div className="forest" aria-hidden="true" />
      <header className="glass">
        <a href="/"><ArrowLeft size={18} /> WA Power Accountability</a>
        <ReadingControls {...{ fontSize, setFontSize, contrast, setContrast }} />
      </header>
      <main>{children}</main>
    </div>
  )
}
