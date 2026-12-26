export const MIN_PLACE_QUERY_LENGTH = 3

const NOMINATIM = 'https://nominatim.openstreetmap.org'
const NOMINATIM_MIN_INTERVAL_MS = 1100

let chain: Promise<unknown> = Promise.resolve()
let lastAt = 0

function nominatimFetch(url: string): Promise<Response> {
  const run = async (): Promise<Response> => {
    const wait = lastAt + NOMINATIM_MIN_INTERVAL_MS - Date.now()
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
    lastAt = Date.now()
    return await fetch(url, { headers: { Accept: 'application/json' } })
  }
  const result = chain.then(run, run)
  chain = result.catch((): undefined => undefined)
  return result
}

export interface PlaceSearchResult {
  id: string
  name: string
  displayName: string
  lat: number
  lng: number
}

export interface ReversePlaceResult {
  name: string
  displayName: string
}

export function buildPlaceSearchUrl(query: string): string {
  const url = new URL(`${NOMINATIM}/search`)
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('limit', '6')
  url.searchParams.set('accept-language', 'vi,en')
  url.searchParams.set('q', query.trim())
  return url.toString()
}

export function buildReversePlaceUrl(lat: number, lng: number): string {
  const url = new URL(`${NOMINATIM}/reverse`)
  url.searchParams.set('lat', String(lat))
  url.searchParams.set('lon', String(lng))
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('zoom', '18')
  url.searchParams.set('addressdetails', '1')
  url.searchParams.set('accept-language', 'vi')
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

function textField(address: Record<string, unknown>, key: string): string {
  const value = address[key]
  return typeof value === 'string' ? value.trim() : ''
}

export function parseReversePlace(value: unknown): ReversePlaceResult | null {
  if (!value || typeof value !== 'object') return null
  const place = value as Record<string, unknown>
  if (place.error) return null
  const rawName = typeof place.name === 'string' ? place.name.trim() : ''
  const displayName = typeof place.display_name === 'string' ? place.display_name.trim() : ''
  const address =
    place.address && typeof place.address === 'object' ? (place.address as Record<string, unknown>) : {}
  const street =
    textField(address, 'road') ||
    textField(address, 'pedestrian') ||
    textField(address, 'footway') ||
    textField(address, 'quarter') ||
    textField(address, 'neighbourhood') ||
    textField(address, 'hamlet') ||
    textField(address, 'village')
  const district = textField(address, 'suburb') || textField(address, 'city_district') || textField(address, 'county')
  const city = textField(address, 'city') || textField(address, 'town') || textField(address, 'state')
  const parts = [street, district, city].filter(Boolean)
  const uniqueParts = parts.filter((part, index) => parts.indexOf(part) === index)
  const fallback = displayName.split(',')[0]?.trim() || ''
  const name = rawName || uniqueParts.slice(0, 3).join(', ') || fallback
  if (!name) return null
  return {
    name: name.slice(0, 120),
    displayName: (displayName || name).slice(0, 400)
  }
}

export async function fetchPlaceSearchResults(query: string): Promise<PlaceSearchResult[]> {
  const response = await nominatimFetch(buildPlaceSearchUrl(query))
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const data: unknown = await response.json()
  return parsePlaceSearchResults(data)
}

export async function reverseGeocodePlace(lat: number, lng: number): Promise<ReversePlaceResult | null> {
  try {
    const response = await nominatimFetch(buildReversePlaceUrl(lat, lng))
    if (!response.ok) return null
    const data: unknown = await response.json()
    return parseReversePlace(data)
  } catch {
    return null
  }
}
