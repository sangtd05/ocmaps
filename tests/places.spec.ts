import { describe, expect, it } from 'vitest'
import {
  emptyPlacesFile,
  formatCoordinates,
  newPlaceId,
  parsePlacesFile,
  removePlace,
  serializePlacesFile,
  upsertPlace,
  type Place
} from '../src/places'

function place(overrides: Partial<Place> = {}): Place {
  return {
    id: 'place-1',
    name: 'Coffee shop',
    lat: 21.0285,
    lng: 105.8542,
    note: 'Quiet upstairs',
    createdAt: '2026-12-26T00:00:00.000Z',
    updatedAt: '2026-12-26T00:00:00.000Z',
    ...overrides
  }
}

describe('places file', () => {
  it('returns an empty file', () => {
    expect(emptyPlacesFile()).toEqual({ version: 1, places: [] })
  })

  it('round-trips places through JSON', () => {
    const file = { version: 1 as const, places: [place()] }
    const serialized = serializePlacesFile(file)
    expect(serialized.endsWith('\n')).toBe(true)
    expect(parsePlacesFile(JSON.parse(serialized))).toEqual(file)
  })

  it('defaults a missing note and timestamps', () => {
    const parsed = parsePlacesFile({
      places: [{ id: 'a', name: 'Home', lat: 10.5, lng: 106.25 }]
    })
    expect(parsed.places[0].note).toBe('')
    expect(parsed.places[0].createdAt).toBe('')
    expect(parsed.places[0].updatedAt).toBe('')
  })

  it('rejects malformed files instead of silently dropping places', () => {
    expect(() => parsePlacesFile(null)).toThrow(/places/)
    expect(() => parsePlacesFile({ version: 1 })).toThrow(/places/)
    expect(() => parsePlacesFile({ places: 'nope' })).toThrow(/places/)
    expect(() => parsePlacesFile({ places: [{ id: 'a', name: 'A', lat: 91, lng: 0 }] })).toThrow(/latitude/)
    expect(() => parsePlacesFile({ places: [{ id: 'a', name: 'A', lat: 0, lng: 181 }] })).toThrow(/longitude/)
    expect(() => parsePlacesFile({ places: [{ id: '', name: 'A', lat: 0, lng: 0 }] })).toThrow(/no id/)
    expect(() => parsePlacesFile({ places: [{ id: 'a', name: ' ', lat: 0, lng: 0 }] })).toThrow(/no name/)
  })

  it('rejects duplicate ids', () => {
    expect(() =>
      parsePlacesFile({
        places: [
          { id: 'dup', name: 'One', lat: 0, lng: 0 },
          { id: 'dup', name: 'Two', lat: 1, lng: 1 }
        ]
      })
    ).toThrow(/Duplicate place id/)
  })
})

describe('place list updates', () => {
  it('appends new places and replaces edited ones', () => {
    const first = place()
    expect(upsertPlace([], first)).toEqual([first])
    const updated = place({ name: 'Updated', updatedAt: '2026-12-26T01:00:00.000Z' })
    expect(upsertPlace([first], updated)).toEqual([updated])
  })

  it('removes a place by id', () => {
    const first = place()
    const second = place({ id: 'place-2', name: 'Park' })
    expect(removePlace([first, second], first.id)).toEqual([second])
    expect(removePlace([first], 'missing')).toEqual([first])
  })

  it('formats coordinates for the sidebar', () => {
    expect(formatCoordinates({ lat: 21.0285, lng: 105.8542 })).toBe('21.02850, 105.85420')
  })

  it('generates non-empty unique ids', () => {
    const ids = new Set(Array.from({ length: 20 }, () => newPlaceId()))
    expect(ids.size).toBe(20)
    expect([...ids].every(Boolean)).toBe(true)
  })
})
