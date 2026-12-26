import { describe, expect, it } from 'vitest'
import { buildPlaceSearchUrl, buildReversePlaceUrl, parsePlaceSearchResults, parseReversePlace } from '../src/placeSearch'

describe('place search', () => {
  it('builds a Nominatim query URL', () => {
    const url = new URL(buildPlaceSearchUrl('  Hoàn Kiếm  '))
    expect(url.origin + url.pathname).toBe('https://nominatim.openstreetmap.org/search')
    expect(url.searchParams.get('format')).toBe('jsonv2')
    expect(url.searchParams.get('limit')).toBe('6')
    expect(url.searchParams.get('accept-language')).toBe('vi,en')
    expect(url.searchParams.get('q')).toBe('Hoàn Kiếm')
  })

  it('parses valid Nominatim results', () => {
    const results = parsePlaceSearchResults([
      {
        place_id: 123,
        osm_type: 'way',
        osm_id: 456,
        lat: '21.0288313',
        lon: '105.8525357',
        name: 'Hồ Hoàn Kiếm',
        display_name: 'Hồ Hoàn Kiếm, Phường Hoàn Kiếm, Hà Nội, Việt Nam'
      }
    ])
    expect(results).toEqual([
      {
        id: 'way/456',
        name: 'Hồ Hoàn Kiếm',
        displayName: 'Hồ Hoàn Kiếm, Phường Hoàn Kiếm, Hà Nội, Việt Nam',
        lat: 21.0288313,
        lng: 105.8525357
      }
    ])
  })

  it('falls back to the first address part when name is missing', () => {
    const results = parsePlaceSearchResults([
      { place_id: 9, lat: 10.5, lon: 106.25, name: '', display_name: 'Some street, District 1, Hồ Chí Minh' }
    ])
    expect(results[0].id).toBe('9')
    expect(results[0].name).toBe('Some street')
  })

  it('drops malformed, out-of-range and duplicate results', () => {
    const results = parsePlaceSearchResults([
      null,
      { lat: 21, lon: 105 },
      { display_name: 'Bad lat', lat: 'x', lon: '105' },
      { display_name: 'Out of range', lat: 95, lon: 105 },
      { place_id: 1, osm_type: 'node', osm_id: 7, name: 'One', display_name: 'One', lat: 21, lon: 105 },
      { place_id: 1, osm_type: 'node', osm_id: 7, name: 'One again', display_name: 'One', lat: 21, lon: 105 },
      { place_id: 2, osm_type: 'node', osm_id: 8, name: 'Two', display_name: 'Two', lat: 21.1, lon: 105.1 }
    ])
    expect(results.map((result) => result.name)).toEqual(['One', 'Two'])
  })

  it('returns an empty list for a non-array payload', () => {
    expect(parsePlaceSearchResults({ error: 'nope' })).toEqual([])
    expect(parsePlaceSearchResults(null)).toEqual([])
  })
})

describe('reverse place lookup', () => {
  it('builds a reverse geocoding URL', () => {
    const url = new URL(buildReversePlaceUrl(21.0285, 105.8542))
    expect(url.origin + url.pathname).toBe('https://nominatim.openstreetmap.org/reverse')
    expect(url.searchParams.get('lat')).toBe('21.0285')
    expect(url.searchParams.get('lon')).toBe('105.8542')
    expect(url.searchParams.get('format')).toBe('jsonv2')
    expect(url.searchParams.get('zoom')).toBe('18')
    expect(url.searchParams.get('addressdetails')).toBe('1')
    expect(url.searchParams.get('accept-language')).toBe('vi')
  })

  it('uses the OSM name when available', () => {
    expect(
      parseReversePlace({
        name: 'Hồ Hoàn Kiếm',
        display_name: 'Hồ Hoàn Kiếm, Phường Hoàn Kiếm, Hà Nội, Việt Nam',
        address: { road: 'Đường Lê Thái Tổ', city: 'Hà Nội' }
      })
    ).toEqual({
      name: 'Hồ Hoàn Kiếm',
      displayName: 'Hồ Hoàn Kiếm, Phường Hoàn Kiếm, Hà Nội, Việt Nam'
    })
  })

  it('builds a concise name from the address when OSM has no name', () => {
    expect(
      parseReversePlace({
        display_name: '123 Đường Lê Lợi, Phường Bến Nghé, Quận 1, Hồ Chí Minh, Việt Nam',
        address: {
          road: 'Đường Lê Lợi',
          suburb: 'Phường Bến Nghé',
          city_district: 'Quận 1',
          city: 'Hồ Chí Minh'
        }
      })
    ).toEqual({
      name: 'Đường Lê Lợi, Phường Bến Nghé, Hồ Chí Minh',
      displayName: '123 Đường Lê Lợi, Phường Bến Nghé, Quận 1, Hồ Chí Minh, Việt Nam'
    })
  })

  it('falls back to the first display name part and rejects failed lookups', () => {
    expect(parseReversePlace({ display_name: 'Some place, Hà Nội' })?.name).toBe('Some place')
    expect(parseReversePlace({ error: 'Unable to geocode' })).toBeNull()
    expect(parseReversePlace({})).toBeNull()
    expect(parseReversePlace(null)).toBeNull()
  })
})
