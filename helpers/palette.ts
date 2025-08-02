// lib/palette.ts
export type Palette = {
  background: string
  text:       string
  primary:    string
  secondary:  string
  accent:     string
}

const MAP: Record<keyof Palette, string> = {
  background: '--background',
  text:       '--foreground',
  primary:    '--primary',
  secondary:  '--secondary',
  accent:     '--accent',
}

export function applyPalette(palette: Palette) {
  const root = document.querySelector('.theme-preview') as HTMLElement

  ;(Object.keys(MAP) as (keyof Palette)[]).forEach(key => {
    root.style.setProperty(MAP[key], palette[key])
  })

  localStorage.setItem('palette', JSON.stringify(palette))
}

export function loadSavedPalette() {
  if (typeof window === 'undefined') return
  const raw = localStorage.getItem('palette')
  if (raw) {
    try { applyPalette(JSON.parse(raw)) } catch { /* ignore */ }
  }
}

export function paletteURL(palette: Palette) {
  // realtimecolors uses dash‑separated hex codes (no leading #)
  const chain = [palette.background, palette.text, palette.primary,
                 palette.secondary, palette.accent]
    .map(c => c.replace('#', ''))
    .join('-')

  return `https://realtimecolors.com/?colors=${chain}`
}
