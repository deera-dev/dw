import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { messages } from '@/shared/messages'
import type { Point } from './api'
import { loadGoogleMaps } from './google-maps'
import { darkMap, markerColor } from './map-style'

export type Mark = Point & {
  id: string
  label: string
  kind: 'denny' | 'wulan' | 'place'
}

const JAKARTA = { lat: -6.2088, lng: 106.8456 }
const CLOSEST_ZOOM = 16
const SINGLE_PIN = 'M0,0 C-2,-8 -9,-10 -9,-18 A9,9 0 1,1 9,-18 C9,-10 2,-8 0,0 z'

function drawMark(
  map: google.maps.Map,
  { latitude, longitude, label, kind }: Mark,
  onOpen: () => void,
) {
  const isPerson = kind !== 'place'
  const marker = new google.maps.Marker({
    map,
    title: label,
    position: { lat: latitude, lng: longitude },
    zIndex: isPerson ? 2 : 1,
    icon: {
      path: SINGLE_PIN,
      fillColor: markerColor[kind],
      fillOpacity: 1,
      strokeColor: isPerson ? markerColor.place : markerColor.outline,
      strokeWeight: 2,
      scale: isPerson ? 1.6 : 1,
      labelOrigin: new google.maps.Point(0, -18),
    },
    ...(isPerson && {
      label: {
        text: label.charAt(0),
        color: markerColor.place,
        fontWeight: '800',
        fontSize: '16px',
      },
    }),
  })
  if (!isPerson) marker.addListener('click', onOpen)
  return marker
}

export function MapView({
  marks,
  onOpen,
}: {
  marks: Mark[]
  onOpen: (id: string) => void
}) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<google.maps.Map | null>(null)
  const [failed, setFailed] = useState(false)
  const isFramed = useRef(false)
  const openMark = useEffectEvent(onOpen)

  useEffect(() => {
    let isGone = false
    loadGoogleMaps()
      .then(() => {
        if (isGone || !container.current) return
        setMap(
          new google.maps.Map(container.current, {
            center: JAKARTA,
            zoom: 11,
            styles: darkMap,
            backgroundColor: '#1b1e27',
            disableDefaultUI: true,
            zoomControl: true,
            clickableIcons: false,
            gestureHandling: 'cooperative',
          }),
        )
      })
      .catch(() => setFailed(true))
    return () => {
      isGone = true
    }
  }, [])

  useEffect(() => {
    if (!map) return
    const drawn = marks.map((mark) => drawMark(map, mark, () => openMark(mark.id)))
    if (!isFramed.current && marks.length > 0) {
      isFramed.current = true
      const bounds = new google.maps.LatLngBounds()
      for (const { latitude, longitude } of marks) {
        bounds.extend({ lat: latitude, lng: longitude })
      }
      map.fitBounds(bounds, 56)
      google.maps.event.addListenerOnce(map, 'idle', () => {
        if ((map.getZoom() ?? 0) > CLOSEST_ZOOM) map.setZoom(CLOSEST_ZOOM)
      })
    }
    return () => {
      for (const marker of drawn) marker.setMap(null)
    }
  }, [map, marks])

  if (failed) return <p className="px-gutter py-3">{messages.map.mapFailed}</p>
  return (
    <section
      ref={container}
      aria-label={messages.menu.map}
      className="mx-gutter h-[45dvh] min-h-72 overflow-hidden rounded-panel bg-raised"
    />
  )
}
