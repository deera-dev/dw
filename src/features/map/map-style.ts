export const darkMap: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#1b1e27' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#b9bcc8' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#101218' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#343844' }] },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: '#4a4f5e' }],
  },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#101218' }] },
]

export const markerColor = {
  denny: '#2f5fbd',
  wulan: '#b8366a',
  place: '#f4f3f6',
  outline: '#101218',
} as const
