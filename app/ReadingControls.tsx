'use client'
import { useEffect } from 'react'
import { Contrast } from 'lucide-react'

type Settings = {
  fontSize: number
  setFontSize: (value: number) => void
  contrast: boolean
  setContrast: (value: boolean) => void
}
export default function ReadingControls({ fontSize, setFontSize, contrast, setContrast }: Settings) {
  useEffect(() => {
    const root = document.documentElement
    root.style.fontSize = ['93.75%', '100%', '118.75%'][fontSize]
    return () => {
      root.style.removeProperty('font-size')
    }
  }, [fontSize])
  return (
    <div className="reading" role="group" aria-label="Reading preferences">
      <div className="size-buttons">
        {['A−', 'A', 'A+'].map((label, index) => (
          <button
            key={label}
            aria-label={['Smaller text', 'Default text size', 'Larger text'][index]}
            aria-pressed={fontSize === index}
            onClick={() => setFontSize(index)}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="contrast-toggle"
        role="switch"
        aria-label="High Contrast"
        aria-checked={contrast}
        onClick={() => setContrast(!contrast)}
      >
        <Contrast size={18} aria-hidden="true" />
        <span className="contrast-label">
          <span>High </span>Contrast
        </span>
        <span className="switch-track" aria-hidden="true" />
      </button>
    </div>
  )
}
