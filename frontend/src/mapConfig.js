// Shared map settings. Change the look of every map here.

export const CENTER = [43.238, 76.945] // Almaty

// Two basemaps the visitor can switch between: light grey (default) and dark.
// If VITE_CARTO_KEY is set in .env.local, CARTO tiles are used; without a key,
// the Esri grey canvas maps are used instead.
const cartoKey = import.meta.env.VITE_CARTO_KEY

const carto = (style) =>
  `https://basemaps.cartocdn.com/rastertiles/${style}/{z}/{x}/{y}.png?key=${cartoKey}`
const esri = (style) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${style}/MapServer/tile/{z}/{y}/{x}`

export const TILE_URLS = {
  grey: cartoKey ? carto('light_all') : esri('World_Light_Gray_Base'),
  dark: cartoKey ? carto('dark_all') : esri('World_Dark_Gray_Base'),
}

// Contrast tuning, so that roads stay visible. CARTO's dark tiles are much darker
// than Esri's, so the two need different values.
export const TILE_FILTERS = {
  grey: cartoKey ? 'grayscale(1) brightness(0.88)' : 'grayscale(1) brightness(0.8) contrast(1.6)',
  dark: cartoKey ? 'grayscale(1) brightness(1.5)' : 'grayscale(1) brightness(1.25) contrast(2.4)',
}

export const DEFAULT_MAP_THEME = 'grey'
export const TILE_URL = TILE_URLS[DEFAULT_MAP_THEME]

export const TILE_OPTIONS = cartoKey
  ? {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    }
  : {
      maxNativeZoom: 16, // Esri has no tiles above zoom 16; Leaflet scales them up
      maxZoom: 19,
      attribution: 'Tiles &copy; Esri',
    }

// Single report dot. Locations are already shifted by the database.
export const DOT_STYLE = {
  radius: 7,
  color: '#303A2E',
  weight: 2,
  fillColor: '#E77D43',
  fillOpacity: 0.95,
  className: 'report-dot',
}

// Soft area blob used when the heatmap switch is on.
export const HEAT_STYLE = {
  radius: 34,
  stroke: false,
  fillColor: '#E77D43',
  fillOpacity: 0.28,
  className: 'report-heat',
}

const DISTRICT_BASE = { radius: 2600, weight: 1, dashArray: '4 10', fillOpacity: 0.05 }

export const DISTRICT_STYLES = {
  grey: { ...DISTRICT_BASE, weight: 1.5, color: '#303A2E', opacity: 0.6, fillColor: '#303A2E' },
  dark: { ...DISTRICT_BASE, color: '#B7C3AA', opacity: 0.5, fillColor: '#B7C3AA' },
}
