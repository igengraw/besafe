import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { TILE_URLS, TILE_FILTERS, TILE_OPTIONS } from '../mapConfig'
import useMapTheme from '../useMapTheme'
import MapThemeSwitch from './MapThemeSwitch'
import { CITY_CENTER, DISTRICTS } from '../data/districts'

const PIN_ICON = L.divIcon({
  className: 'location-pin',
  html: '<span></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
})

// Click the map to place a pin, then drag it to adjust.
// District buttons move the map and place the pin at the district centre
// (also a keyboard-friendly way to choose a spot).
//
// value:    { lat, lng } or null
// onChange: called with { lat, lng } when the pin is placed or moved
//
// The exact position is sent to the Edge Function over HTTPS and shifted by
// 200-300 m in the database before saving. The original is never stored.
export default function LocationPicker({ value, onChange }) {
  const [mapTheme, setMapTheme] = useMapTheme()
  const startThemeRef = useRef(mapTheme)
  const containerRef = useRef(null)
  const tileLayerRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)
  const onChangeRef = useRef(onChange)
  const startRef = useRef(value)

  useEffect(() => {
    onChangeRef.current = onChange
  })

  // Create the map once
  useEffect(() => {
    const start = startRef.current
    const map = L.map(containerRef.current).setView(
      start ? [start.lat, start.lng] : CITY_CENTER,
      start ? 14 : 12
    )
    tileLayerRef.current = L.tileLayer(TILE_URLS[startThemeRef.current], TILE_OPTIONS).addTo(map)
    map.on('click', (e) => onChangeRef.current({ lat: e.latlng.lat, lng: e.latlng.lng }))
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      tileLayerRef.current = null
      markerRef.current = null
    }
  }, [])

  // Switch tiles without resetting the map position
  useEffect(() => {
    tileLayerRef.current?.setUrl(TILE_URLS[mapTheme])
  }, [mapTheme])

  // Keep the pin in sync with the value
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (!value) {
      if (markerRef.current) markerRef.current.remove()
      markerRef.current = null
      return
    }

    const latlng = [value.lat, value.lng]
    if (!markerRef.current) {
      const marker = L.marker(latlng, { icon: PIN_ICON, draggable: true }).addTo(map)
      marker.on('dragend', () => {
        const p = marker.getLatLng()
        onChangeRef.current({ lat: p.lat, lng: p.lng })
      })
      markerRef.current = marker
    } else {
      markerRef.current.setLatLng(latlng)
    }
  }, [value])

  function pickDistrict(district) {
    onChange({ lat: district.center[0], lng: district.center[1] })
    if (mapRef.current) mapRef.current.flyTo(district.center, 14)
  }

  return (
    <div className="location-picker">
      <p className="field-label">Jump to a district (optional)</p>
      <div className="location-chips">
        {DISTRICTS.map((district) => (
          <button
            key={district.id}
            type="button"
            className="location-chip"
            onClick={() => pickDistrict(district)}
          >
            {district.name}
          </button>
        ))}
      </div>

      <div
        className={`location-map-wrap map-theme-${mapTheme}`}
        style={{ '--map-filter': TILE_FILTERS[mapTheme] }}
      >
        <div
          ref={containerRef}
          className="location-map"
          role="application"
          aria-label="Map. Click to place a pin, then drag the pin to adjust."
        />
        <MapThemeSwitch theme={mapTheme} onChange={setMapTheme} />
      </div>

      <p className="map-note" aria-live="polite">
        {value ? 'Pin placed. Drag it to adjust.' : 'No pin yet. Click the map to place one.'}
      </p>
    </div>
  )
}
