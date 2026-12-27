const KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY || null
const CALLBACK = 'dwMapsReady'

export const hasGoogleMaps = KEY !== null

let loading: Promise<void> | null = null

function addScript(key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    Object.assign(window, { [CALLBACK]: () => resolve() })
    const script = document.createElement('script')
    const query = new URLSearchParams({
      key,
      callback: CALLBACK,
      loading: 'async',
      language: 'id',
      region: 'ID',
      v: 'weekly',
    })
    script.src = `https://maps.googleapis.com/maps/api/js?${query}`
    script.async = true
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error('Failed to fetch Google Maps'))
    }
    document.head.append(script)
  })
}

export async function loadGoogleMaps(): Promise<void> {
  if (!KEY) throw new Error('Google Maps has no key')
  loading ??= addScript(KEY)
  return loading
}
