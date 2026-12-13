import { useState } from 'react'
import { DEFAULT_MAP_THEME, TILE_URLS } from './mapConfig'

const THEME_KEY = 'besafe:map-theme'

function readTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    return Object.hasOwn(TILE_URLS, saved) ? saved : DEFAULT_MAP_THEME
  } catch {
    return DEFAULT_MAP_THEME
  }
}

// Map look chosen by the visitor. Shared by all maps and kept in this browser.
export default function useMapTheme() {
  const [theme, setTheme] = useState(readTheme)

  function changeTheme(next) {
    setTheme(next)
    try {
      localStorage.setItem(THEME_KEY, next)
    } catch {
      // Storage is blocked: the choice lasts until the page is closed.
    }
  }

  return [theme, changeTheme]
}
