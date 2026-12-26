export const MIN_PLACE_QUERY_LENGTH = 3

export interface PlaceSearchResult {
  id: string
  name: string
  displayName: string
  lat: number
  lng: number
}

export function buildPlaceSearchUrl(query: string): string {
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('limit', '6')
  url.searchParams.set('accept-language', 'vi,en')
  url.searchParams.set('q', query.trim())
  return url.toString()
}

export function parsePlaceSearchResults(value: unknown): PlaceSearchResult[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const results: PlaceSearchResult[] = []
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue
    const item = raw as Record<string, unknown>
    const displayName = typeof item.display_name === 'string' ? item.display_name.trim() : ''
    const latValue = typeof item.lat === 'number' ? item.lat : typeof item.lat === 'string' ? Number(item.lat) : NaN
    const lngValue = typeof item.lon === 'number' ? item.lon : typeof item.lon === 'string' ? Number(item.lon) : NaN
    if (!displayName || !Number.isFinite(latValue) || !Number.isFinite(lngValue)) continue
    if (latValue < -90 || latValue > 90 || lngValue < -180 || lngValue > 180) continue
    const rawName = typeof item.name === 'string' ? item.name.trim() : ''
    const name = rawName || displayName.split(',')[0]?.trim() || displayName
    const osmType = typeof item.osm_type === 'string' ? item.osm_type : ''
    const osmId = typeof item.osm_id === 'number' || typeof item.osm_id === 'string' ? String(item.osm_id) : ''
    const placeId = typeof item.place_id === 'number' || typeof item.place_id === 'string' ? String(item.place_id) : ''
    const id = osmType && osmId ? `${osmType}/${osmId}` : placeId || `${latValue},${lngValue}`
    if (seen.has(id)) continue
    seen.add(id)
    results.push({
      id,
      name: name.slice(0, 120),
      displayName: displayName.slice(0, 400),
      lat: latValue,
      lng: lngValue
    })
  }
  return results
}
