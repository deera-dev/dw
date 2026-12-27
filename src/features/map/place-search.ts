import type { Point } from './api'
import { loadGoogleMaps } from './google-maps'

export type Suggestion = {
  id: string
  name: string
  address: string
  locate: () => Promise<Point>
}

let session: google.maps.places.AutocompleteSessionToken | null = null

export async function searchPlaces(
  words: string,
  near: Point | null,
): Promise<Suggestion[]> {
  await loadGoogleMaps()
  const { AutocompleteSessionToken, AutocompleteSuggestion } =
    (await google.maps.importLibrary('places')) as google.maps.PlacesLibrary
  session ??= new AutocompleteSessionToken()
  const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input: words,
    sessionToken: session,
    language: 'id',
    region: 'id',
    ...(near && {
      locationBias: {
        center: { lat: near.latitude, lng: near.longitude },
        radius: 20_000,
      },
    }),
  })
  return suggestions.flatMap(({ placePrediction }) => {
    if (!placePrediction) return []
    return [
      {
        id: placePrediction.placeId,
        name: placePrediction.mainText?.text ?? placePrediction.text.text,
        address: placePrediction.secondaryText?.text ?? '',
        locate: async () => {
          const place = placePrediction.toPlace()
          await place.fetchFields({ fields: ['location'] })
          session = null
          if (!place.location) throw new Error('This place has no location')
          return { latitude: place.location.lat(), longitude: place.location.lng() }
        },
      },
    ]
  })
}
