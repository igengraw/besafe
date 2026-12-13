
import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { CENTER, TILE_URL, TILE_OPTIONS } from './mapConfig'

export default function PickerMap({
  onChange,
  initialPosition = null,
}) {
  const containerRef = useRef(null)
  const initialPositionRef = useRef(initialPosition)

  useEffect(() => {
    const map = L.map(containerRef.current).setView(CENTER, 12)
    console.log('[PickerMap] Map initialized')

    L.tileLayer(TILE_URL, TILE_OPTIONS).addTo(map)

    const icon = L.divIcon({
      className: 'pin',
      html: '<span></span>',
      iconSize: [28, 28],
      iconAnchor: [14, 28],
    })

    let marker = null

    function place(latlng) {
      if (!marker) {
        marker = L.marker(latlng, {
          icon,
          draggable: true,
        }).addTo(map)

        marker.on('dragend', () => {
          const point = marker.getLatLng()

          onChange({
            lat: point.lat,
            lng: point.lng,
          })
        })
      } else {
        marker.setLatLng(latlng)
      }

      onChange({
        lat: latlng.lat,
        lng: latlng.lng,
      })
    }

    // Restore the selected point when returning to this step.
    const initial = initialPositionRef.current

    if (
      initial &&
      Number.isFinite(initial.lat) &&
      Number.isFinite(initial.lng)
    ) {
      place([initial.lat, initial.lng])
      map.setView([initial.lat, initial.lng], 15)
    }

    // Click to select or move the pin.
    map.on('click', (event) => {
      console.log('[PickerMap] Click detected:', event.latlng)
      place(event.latlng)
    })

    console.log('[PickerMap] Map initialized')

    return () => {
      map.remove()
    }
  }, [onChange])

  return (
    <div
      ref={containerRef}
      className="map picker"
      role="application"
      aria-label="Select the incident location on the map"
    />
  )
}
