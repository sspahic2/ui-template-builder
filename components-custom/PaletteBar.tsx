'use client'

import { useEffect, useState } from 'react'
import { Palette, applyPalette, paletteURL } from "../helpers/palette";

const KEYS: (keyof Palette)[] = [
  'background',
  'text',
  'primary',
  'secondary',
  'accent',
]

export default function PaletteBar() {
  const [palette, setPalette] = useState<Palette>(() => ({
    background: '#ffffff',
    text: '#000000',
    primary: '#4f46e5',
    secondary: '#e11d48',
    accent: '#10b981',
  }))

  /* load saved palette on first paint */
  useEffect(() => {
    try {
      const saved = localStorage.getItem('palette')
      if (saved) setPalette(JSON.parse(saved))
    } catch {}
  }, [])

  /* update CSS vars + state */
  const onChange = (k: keyof Palette, v: string) => {
    const next = { ...palette, [k]: v }
    setPalette(next)
    applyPalette(next)
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-center gap-4 p-2">
        {KEYS.map(k => (
          <label key={k} className="flex items-center gap-1 text-xs capitalize">
            {k}
            <input
              type="color"
              value={palette[k]}
              onChange={e => onChange(k, e.target.value)}
              className="h-6 w-6 cursor-pointer appearance-none border-none bg-transparent p-0"
            />
          </label>
        ))}

        <a
          href={paletteURL(palette)}
          target="_blank"
          rel="noreferrer"
          className="ml-auto whitespace-nowrap text-xs underline underline-offset-2"
        >
          realtimecolors ↗
        </a>
      </div>
    </div>
  )
}
