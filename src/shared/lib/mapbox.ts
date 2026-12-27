import Mapbox from '@rnmapbox/maps'

const token = process.env.EXPO_PUBLIC_MAPBOX_TOKEN as string | undefined

if (token) {
  Mapbox.setAccessToken(token)
}

export default Mapbox
