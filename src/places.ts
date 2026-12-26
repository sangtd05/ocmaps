export interface Place {
  id: string
  name: string
  lat: number
  lng: number
  note: string
  createdAt: string
  updatedAt: string
}

export interface PlacesFile {
  version: 1
  places: Place[]
}

export function emptyPlacesFile(): PlacesFile {
  return { version: 1, places: [] }
}

export function newPlaceId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  return `place-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parsePlace(raw: unknown, index: number): Place {
  if (!isRecord(raw)) throw new Error(`Place at index ${index} is not an object`)
  const id = typeof raw.id === 'string' ? raw.id.trim() : ''
  const name = typeof raw.name === 'string' ? raw.name.trim() : ''
  if (!id) throw new Error(`Place at index ${index} has no id`)
  if (!name) throw new Error(`Place at index ${index} has no name`)
  if (typeof raw.lat !== 'number' || !Number.isFinite(raw.lat) || raw.lat < -90 || raw.lat > 90) {
    throw new Error(`Place at index ${index} has an invalid latitude`)
  }
  if (typeof raw.lng !== 'number' || !Number.isFinite(raw.lng) || raw.lng < -180 || raw.lng > 180) {
    throw new Error(`Place at index ${index} has an invalid longitude`)
  }
  return {
    id,
    name,
    lat: raw.lat,
    lng: raw.lng,
    note: typeof raw.note === 'string' ? raw.note : '',
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : '',
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : ''
  }
}

export function parsePlacesFile(input: unknown): PlacesFile {
  if (!isRecord(input) || !Array.isArray(input.places)) {
    throw new Error('places.json must contain a "places" array')
  }
  const seen = new Set<string>()
  const places: Place[] = []
  input.places.forEach((raw, index) => {
    const place = parsePlace(raw, index)
    if (seen.has(place.id)) throw new Error(`Duplicate place id: ${place.id}`)
    seen.add(place.id)
    places.push(place)
  })
  return { version: 1, places }
}

export function serializePlacesFile(file: PlacesFile): string {
  return `${JSON.stringify({ version: 1, places: file.places }, null, 2)}\n`
}

export function upsertPlace(places: Place[], place: Place): Place[] {
  const index = places.findIndex((item) => item.id === place.id)
  if (index === -1) return [...places, place]
  const next = [...places]
  next[index] = place
  return next
}

export function removePlace(places: Place[], id: string): Place[] {
  return places.filter((place) => place.id !== id)
}

export function formatCoordinates(place: Pick<Place, 'lat' | 'lng'>): string {
  return `${place.lat.toFixed(5)}, ${place.lng.toFixed(5)}`
}
