<template>
  <div class="ocmaps-app">
    <aside class="ocmaps-side" aria-label="Saved places">
      <header class="ocmaps-header">
        <div class="ocmaps-brand">
          <span class="ocmaps-brand-pin" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 11.65 7 11.65S19 14.25 19 9c0-3.87-3.13-7-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
            </svg>
          </span>
          <div>
            <h1>Maps</h1>
            <p>{{ places.length }} {{ places.length === 1 ? 'place' : 'places' }} · Files / Maps</p>
          </div>
        </div>
        <button v-if="!editingId" class="ocmaps-btn primary" type="button" @click="startAdd">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Add place
        </button>
      </header>

      <div v-if="error" class="ocmaps-banner error" role="alert">
        <span>{{ error }}</span>
        <button type="button" aria-label="Dismiss error" @click="error = ''">×</button>
      </div>
      <div v-if="notice" class="ocmaps-banner success" role="status">{{ notice }}</div>

      <form v-if="editingId" class="ocmaps-form" @submit.prevent="saveDraft">
        <div class="ocmaps-form-head">
          <h2>{{ editingId === 'new' ? 'Add place' : 'Edit place' }}</h2>
          <span v-if="saving" class="ocmaps-saving">Saving…</span>
        </div>
        <label class="ocmaps-field">
          <span>Name</span>
          <input
            ref="nameInput"
            v-model="draft.name"
            type="text"
            maxlength="120"
            placeholder="e.g. Coffee shop"
            required
          />
        </label>
        <label class="ocmaps-field">
          <span>Note</span>
          <textarea
            v-model="draft.note"
            rows="3"
            maxlength="1000"
            placeholder="Why you saved it, hours, tips…"
          />
        </label>
        <div class="ocmaps-coords">
          <label class="ocmaps-field">
            <span>Latitude</span>
            <input v-model.number="draft.lat" type="number" step="any" min="-90" max="90" />
          </label>
          <label class="ocmaps-field">
            <span>Longitude</span>
            <input v-model.number="draft.lng" type="number" step="any" min="-180" max="180" />
          </label>
        </div>
        <p class="ocmaps-hint">Click the map or drag the pin to adjust the location.</p>
        <div class="ocmaps-form-actions">
          <button type="button" class="ocmaps-btn" :disabled="saving" @click="useMyLocation">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
              <circle cx="12" cy="12" r="8" />
            </svg>
            Use my location
          </button>
          <span class="ocmaps-spacer" />
          <button type="button" class="ocmaps-btn" :disabled="saving" @click="cancelEdit">Cancel</button>
          <button type="submit" class="ocmaps-btn primary" :disabled="saving || !draft.name.trim()">
            {{ saving ? 'Saving…' : 'Save place' }}
          </button>
        </div>
      </form>

      <template v-else>
        <div class="ocmaps-search">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" />
          </svg>
          <input v-model="search" type="search" placeholder="Search saved places" aria-label="Search saved places" />
        </div>

        <div class="ocmaps-list-wrap">
          <div v-if="loading || saving" class="ocmaps-state">
            <span class="ocmaps-spinner" aria-hidden="true" />
            {{ loading ? 'Loading saved places…' : 'Saving…' }}
          </div>
          <div v-else-if="loadFailed" class="ocmaps-state">
            <strong>Could not load saved places</strong>
            <span>Check that your OpenCloud session is active and try again.</span>
            <button class="ocmaps-btn" type="button" @click="loadPlaces">Retry</button>
          </div>
          <div v-else-if="!places.length" class="ocmaps-state empty">
            <span class="ocmaps-empty-pin" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z" />
                <circle cx="12" cy="10" r="2.4" />
              </svg>
            </span>
            <strong>No saved places yet</strong>
            <span>Add a place by clicking the map, then keep it in your Maps folder.</span>
            <button class="ocmaps-btn primary" type="button" @click="startAdd">Add your first place</button>
          </div>
          <div v-else-if="!filteredPlaces.length" class="ocmaps-state">
            No places match “{{ search }}”.
          </div>
          <ul v-else class="ocmaps-list">
            <li
              v-for="place in filteredPlaces"
              :key="place.id"
              :class="{ selected: place.id === selectedId }"
            >
              <button class="ocmaps-row-main" type="button" @click="focusPlace(place)">
                <span class="ocmaps-row-pin" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 11.65 7 11.65S19 14.25 19 9c0-3.87-3.13-7-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
                  </svg>
                </span>
                <span class="ocmaps-row-text">
                  <strong>{{ place.name }}</strong>
                  <span v-if="place.note" class="ocmaps-row-note">{{ place.note }}</span>
                  <span class="ocmaps-row-coords">{{ formatCoordinates(place) }}</span>
                </span>
              </button>
              <div class="ocmaps-row-actions">
                <button type="button" title="Edit place" aria-label="Edit place" @click.stop="startEdit(place)">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
                    <path d="m14 6 4 4" />
                  </svg>
                </button>
                <button type="button" class="danger" title="Delete place" aria-label="Delete place" @click.stop="deletePlace(place)">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                  </svg>
                </button>
              </div>
            </li>
          </ul>
        </div>
        <footer class="ocmaps-foot">Stored in <code>Files / Maps / places.json</code></footer>
      </template>
    </aside>

    <div class="ocmaps-map-wrap" :class="{ 'is-editing': !!editingId }">
      <div ref="mapEl" class="ocmaps-map" />
      <div v-if="mapError" class="ocmaps-map-overlay error" role="alert">{{ mapError }}</div>
      <div v-else-if="loading" class="ocmaps-map-overlay">Loading map…</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import * as maplibregl from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useClientService, useSpacesStore } from '@opencloud-eu/web-pkg'
import { formatCoordinates, newPlaceId, type Place, type PlacesFile, removePlace, upsertPlace } from './places'
import { loadPlacesFile, savePlacesFile } from './storage'

maplibregl.setWorkerUrl(maplibreWorkerUrl)

interface DraftPlace {
  name: string
  note: string
  lat: number
  lng: number
}

const clientService = useClientService()
const spacesStore = useSpacesStore()

const mapEl = ref<HTMLElement | null>(null)
const nameInput = ref<HTMLInputElement | null>(null)
const loading = ref(true)
const loadFailed = ref(false)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const places = ref<Place[]>([])
const search = ref('')
const selectedId = ref<string | null>(null)
const editingId = ref<string | 'new' | null>(null)
const mapError = ref('')
const draft = reactive<DraftPlace>({ name: '', note: '', lat: 21.0285, lng: 105.8542 })

let map: maplibregl.Map | null = null
let mapReady = false
let initialFitDone = false
let noticeTimer: number | undefined
const markers = new Map<string, { marker: maplibregl.Marker; element: HTMLElement }>()
let draftMarker: maplibregl.Marker | null = null

const filteredPlaces = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return places.value
  return places.value.filter((place) =>
    `${place.name} ${place.note}`.toLowerCase().includes(query)
  )
})

function errorMessage(e: unknown): string {
  const candidate = e as { message?: string; response?: { data?: { message?: string } } }
  return candidate?.response?.data?.message || candidate?.message || String(e)
}

function showNotice(text: string): void {
  notice.value = text
  if (noticeTimer) window.clearTimeout(noticeTimer)
  noticeTimer = window.setTimeout(() => {
    notice.value = ''
    noticeTimer = undefined
  }, 2600)
}

function createPinElement(label: string, selected = false, isDraft = false): HTMLElement {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = `ocmaps-marker${selected ? ' is-selected' : ''}${isDraft ? ' is-draft' : ''}`
  button.setAttribute('aria-label', label)
  button.title = label
  button.innerHTML =
    '<svg viewBox="0 0 32 40" width="32" height="40" aria-hidden="true">' +
    '<path class="ocmaps-marker-shadow" d="M16 39C16 39 28 25.5 28 15a12 12 0 1 0-24 0c0 10.5 12 24 12 24Z"/>' +
    '<path class="ocmaps-marker-body" d="M16 36C16 36 26 24.3 26 15a10 10 0 1 0-20 0c0 9.3 10 21 10 21Z"/>' +
    '<circle class="ocmaps-marker-dot" cx="16" cy="15" r="4.2"/>' +
    '</svg>'
  return button
}

function removeDraftMarker(): void {
  if (draftMarker) {
    draftMarker.remove()
    draftMarker = null
  }
}

function renderMarkers(): void {
  if (!map || !mapReady) return
  for (const { marker } of markers.values()) marker.remove()
  markers.clear()
  removeDraftMarker()

  for (const place of places.value) {
    if (editingId.value === place.id) continue
    const element = createPinElement(place.name, place.id === selectedId.value)
    element.addEventListener('click', (event) => {
      event.stopPropagation()
      if (editingId.value) return
      selectedId.value = place.id
      updateMarkerSelection()
      focusPlace(place, false)
    })
    const marker = new maplibregl.Marker({ element, anchor: 'bottom' })
      .setLngLat([place.lng, place.lat])
      .addTo(map)
    markers.set(place.id, { marker, element })
  }

  if (editingId.value) {
    const element = createPinElement(draft.name.trim() || 'New place', true, true)
    draftMarker = new maplibregl.Marker({
      element,
      anchor: 'bottom',
      draggable: true
    })
      .setLngLat([draft.lng, draft.lat])
      .addTo(map)
    draftMarker.on('dragend', () => {
      if (!draftMarker) return
      const position = draftMarker.getLngLat()
      draft.lat = position.lat
      draft.lng = position.lng
    })
  }
}

function updateMarkerSelection(): void {
  for (const [id, { element }] of markers.entries()) {
    const selected = id === selectedId.value
    element.classList.toggle('is-selected', selected)
    const title = places.value.find((place) => place.id === id)?.name || ''
    element.setAttribute('aria-label', title)
    element.title = title
  }
}

function updateMapCursor(): void {
  if (!map) return
  map.getCanvas().style.cursor = editingId.value ? 'crosshair' : ''
}

function fitInitialView(): void {
  if (!map || !mapReady || loading.value || initialFitDone) return
  initialFitDone = true
  if (!places.value.length) return
  if (places.value.length === 1) {
    const place = places.value[0]
    map.jumpTo({ center: [place.lng, place.lat], zoom: 13 })
    return
  }
  const bounds = new maplibregl.LngLatBounds()
  for (const place of places.value) bounds.extend([place.lng, place.lat])
  map.fitBounds(bounds, { padding: 60, maxZoom: 14, duration: 0 })
}

function initMap(): void {
  if (!mapEl.value) return
  try {
    map = new maplibregl.Map({
      container: mapEl.value,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>',
            maxzoom: 19
          }
        },
        layers: [
          {
            id: 'osm-raster',
            type: 'raster',
            source: 'osm'
          }
        ]
      },
      center: [105.8542, 21.0285],
      zoom: 5,
      attributionControl: { compact: true },
      maxZoom: 19
    })
    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left')
    map.on('load', () => {
      mapReady = true
      const attribution = map
        ?.getContainer()
        .querySelector('.maplibregl-ctrl-attrib.maplibregl-compact')
      attribution?.classList.remove('maplibregl-compact-show')
      attribution?.removeAttribute('open')
      renderMarkers()
      fitInitialView()
    })
    map.on('click', (event) => {
      if (!editingId.value) return
      draft.lat = event.lngLat.lat
      draft.lng = event.lngLat.lng
      if (draftMarker) {
        draftMarker.setLngLat([draft.lng, draft.lat])
      } else {
        renderMarkers()
      }
    })
  } catch (e) {
    mapError.value = errorMessage(e)
  }
}

async function loadPlaces(): Promise<void> {
  loading.value = true
  loadFailed.value = false
  error.value = ''
  try {
    const file = await loadPlacesFile(clientService, spacesStore)
    places.value = file.places
    if (selectedId.value && !places.value.some((place) => place.id === selectedId.value)) {
      selectedId.value = null
    }
    renderMarkers()
    fitInitialView()
  } catch (e) {
    loadFailed.value = true
    error.value = errorMessage(e)
  } finally {
    loading.value = false
    fitInitialView()
  }
}

function startAdd(): void {
  if (saving.value) return
  const center = map?.getCenter()
  editingId.value = 'new'
  selectedId.value = null
  draft.name = ''
  draft.note = ''
  draft.lat = center?.lat ?? 21.0285
  draft.lng = center?.lng ?? 105.8542
  error.value = ''
  renderMarkers()
  updateMapCursor()
  void nextTick(() => nameInput.value?.focus())
}

function startEdit(place: Place): void {
  if (saving.value) return
  editingId.value = place.id
  selectedId.value = place.id
  draft.name = place.name
  draft.note = place.note
  draft.lat = place.lat
  draft.lng = place.lng
  error.value = ''
  renderMarkers()
  updateMapCursor()
  map?.flyTo({ center: [place.lng, place.lat], zoom: Math.max(map.getZoom(), 14) })
  void nextTick(() => nameInput.value?.focus())
}

function cancelEdit(): void {
  editingId.value = null
  error.value = ''
  renderMarkers()
  updateMapCursor()
}

function validDraft(): boolean {
  if (!draft.name.trim()) {
    error.value = 'Name cannot be empty.'
    return false
  }
  if (typeof draft.lat !== 'number' || !Number.isFinite(draft.lat) || draft.lat < -90 || draft.lat > 90) {
    error.value = 'Latitude must be between -90 and 90.'
    return false
  }
  if (typeof draft.lng !== 'number' || !Number.isFinite(draft.lng) || draft.lng < -180 || draft.lng > 180) {
    error.value = 'Longitude must be between -180 and 180.'
    return false
  }
  return true
}

async function saveDraft(): Promise<void> {
  const editing = editingId.value
  if (!editing || saving.value || !validDraft()) return
  const existing = editing === 'new' ? null : places.value.find((place) => place.id === editing)
  if (editing !== 'new' && !existing) {
    error.value = 'Place no longer exists.'
    return
  }
  const now = new Date().toISOString()
  const place: Place = existing
    ? {
        ...existing,
        name: draft.name.trim(),
        note: draft.note.trim(),
        lat: draft.lat,
        lng: draft.lng,
        updatedAt: now
      }
    : {
        id: newPlaceId(),
        name: draft.name.trim(),
        note: draft.note.trim(),
        lat: draft.lat,
        lng: draft.lng,
        createdAt: now,
        updatedAt: now
      }
  const next: Place[] = upsertPlace(places.value, place)
  saving.value = true
  error.value = ''
  try {
    await savePlacesFile(clientService, spacesStore, { version: 1, places: next } satisfies PlacesFile)
    places.value = next
    editingId.value = null
    selectedId.value = place.id
    renderMarkers()
    updateMapCursor()
    showNotice('Saved to Maps/places.json')
    map?.flyTo({ center: [place.lng, place.lat], zoom: Math.max(map?.getZoom() ?? 13, 13) })
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

async function deletePlace(place: Place): Promise<void> {
  if (saving.value || !window.confirm(`Delete “${place.name}” from Maps?`)) return
  const next = removePlace(places.value, place.id)
  saving.value = true
  error.value = ''
  try {
    await savePlacesFile(clientService, spacesStore, { version: 1, places: next })
    places.value = next
    if (selectedId.value === place.id) selectedId.value = null
    renderMarkers()
    showNotice('Place deleted')
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

function focusPlace(place: Place, zoom = true): void {
  if (editingId.value) return
  selectedId.value = place.id
  updateMarkerSelection()
  if (zoom && map) {
    map.flyTo({ center: [place.lng, place.lat], zoom: Math.max(map.getZoom(), 14) })
  }
}

function useMyLocation(): void {
  if (!navigator.geolocation) {
    error.value = 'Geolocation is not supported by this browser.'
    return
  }
  error.value = ''
  navigator.geolocation.getCurrentPosition(
    (position) => {
      draft.lat = position.coords.latitude
      draft.lng = position.coords.longitude
      renderMarkers()
      map?.flyTo({ center: [draft.lng, draft.lat], zoom: Math.max(map?.getZoom() ?? 14, 15) })
    },
    (geoError) => {
      error.value = geoError.message || 'Could not read your location.'
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
  )
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && editingId.value && !saving.value) cancelEdit()
}

onMounted(() => {
  initMap()
  window.addEventListener('keydown', onKeydown)
  void loadPlaces()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  if (noticeTimer) window.clearTimeout(noticeTimer)
  for (const { marker } of markers.values()) marker.remove()
  markers.clear()
  removeDraftMarker()
  map?.remove()
  map = null
  mapReady = false
})
</script>
