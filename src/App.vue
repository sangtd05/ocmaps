<template>
  <div
    class="ocmaps-app"
    :class="{ 'is-editing': !!editingId, 'is-light-map': lightMap }"
    @click="settingsOpen = false"
  >
    <div ref="mapEl" class="ocmaps-map" />
    <div v-if="mapError" class="ocmaps-map-error" role="alert">{{ mapError }}</div>

    <aside
      class="ocmaps-panel"
      :class="{ 'is-collapsed': !panelOpen, 'is-form': !!editingId }"
      aria-label="Saved places"
    >
      <template v-if="!editingId">
        <header class="ocmaps-head">
          <div class="ocmaps-wordmark">
            <h1>Maps</h1>
          </div>
          <div class="ocmaps-head-actions">
            <span class="ocmaps-count">{{ places.length }} saved</span>
            <button
              type="button"
              class="ocmaps-settings-btn"
              :class="{ active: settingsOpen }"
              aria-label="Map settings"
              title="Map settings"
              :aria-expanded="settingsOpen"
              @click.stop="settingsOpen = !settingsOpen"
            >
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.9 19.35a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.54 15a1.7 1.7 0 0 0-1.55-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.65 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.54a1.7 1.7 0 0 0 1.03-1.55V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.1 4.65a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.46 9c.13.62.66 1.03 1.55 1.03H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51.97Z" />
              </svg>
            </button>
            <button
              type="button"
              class="ocmaps-settings-btn"
              :aria-label="panelOpen ? 'Collapse Maps panel' : 'Expand Maps panel'"
              :title="panelOpen ? 'Collapse Maps panel' : 'Expand Maps panel'"
              :aria-expanded="panelOpen"
              @click.stop="togglePanel"
            >
              <svg v-if="panelOpen" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m15 6-6 6 6 6" />
              </svg>
              <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          </div>
        </header>

        <div v-if="settingsOpen" class="ocmaps-settings" role="dialog" aria-label="Map settings" @click.stop>
          <div class="ocmaps-settings-title">Map settings</div>
          <button
            type="button"
            class="ocmaps-setting"
            role="switch"
            :aria-checked="lightMap ? 'true' : 'false'"
            @click="toggleLightMap"
          >
            <span class="ocmaps-setting-copy">
              <strong>Light map</strong>
              <span>Keep OpenStreetMap tiles bright when dark mode is on.</span>
            </span>
            <span class="ocmaps-switch" :class="{ on: lightMap }" aria-hidden="true"><span /></span>
          </button>
        </div>

        <div class="ocmaps-search">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4.2 4.2" />
          </svg>
          <input
            v-model="search"
            type="search"
            placeholder="Search saved places or addresses"
            aria-label="Search saved places or addresses"
            @focus="panelOpen = true"
          />
          <button v-if="search" type="button" class="ocmaps-clear" aria-label="Clear search" @click="search = ''">×</button>
        </div>

        <div v-if="error" class="ocmaps-alert" role="alert">
          <span>{{ error }}</span>
          <button type="button" aria-label="Dismiss error" @click="error = ''">×</button>
        </div>

        <div v-if="panelOpen" class="ocmaps-list-wrap">
          <div v-if="loading || saving" class="ocmaps-state">
            <span class="ocmaps-spinner" aria-hidden="true" />
            <span>{{ loading ? 'Loading saved places…' : 'Saving…' }}</span>
          </div>
          <div v-else-if="loadFailed" class="ocmaps-state">
            <span class="ocmaps-state-icon">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 3 2.8 19h18.4L12 3Z" />
                <path d="M12 9v4.5M12 16.5h.01" />
              </svg>
            </span>
            <strong>Could not load your places</strong>
            <span>Check your OpenCloud session and try again.</span>
            <button type="button" class="ocmaps-btn primary" @click="loadPlaces">Retry</button>
          </div>
          <template v-else>
            <section v-if="search.trim()" class="ocmaps-results" aria-label="Place search results">
              <div class="ocmaps-section-title">Places on the map</div>
              <div v-if="searchingPlaces" class="ocmaps-result-state">
                <span class="ocmaps-spinner ocmaps-spinner-sm" aria-hidden="true" />
                <span>Searching places…</span>
              </div>
              <div v-else-if="placeSearchError" class="ocmaps-result-state">{{ placeSearchError }}</div>
              <div v-else-if="search.trim().length < MIN_PLACE_QUERY_LENGTH" class="ocmaps-result-state">
                Type at least {{ MIN_PLACE_QUERY_LENGTH }} characters to search addresses.
              </div>
              <div v-else-if="!placeResults.length" class="ocmaps-result-state">No places found on the map.</div>
              <ul v-else class="ocmaps-result-list">
                <li v-for="result in placeResults" :key="result.id">
                  <button
                    type="button"
                    class="ocmaps-result"
                    :title="`Add ${result.displayName}`"
                    @click="chooseSearchResult(result)"
                  >
                    <span class="ocmaps-result-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z" />
                        <circle cx="12" cy="10" r="2.4" />
                      </svg>
                    </span>
                    <span class="ocmaps-result-text">
                      <strong>{{ result.name }}</strong>
                      <span>{{ result.displayName }}</span>
                    </span>
                    <span class="ocmaps-result-add" aria-hidden="true">+</span>
                  </button>
                </li>
              </ul>
            </section>

            <div v-if="!places.length" class="ocmaps-state ocmaps-empty">
              <span class="ocmaps-empty-art" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z" />
                  <circle cx="12" cy="10" r="2.4" />
                </svg>
              </span>
              <strong>No saved places yet</strong>
              <span>Click any point on the map to save a place. It stays in your OpenCloud Files under Maps.</span>
            </div>
            <template v-else>
              <div v-if="search.trim()" class="ocmaps-section-title">Saved places</div>
              <div v-if="!filteredPlaces.length" class="ocmaps-state ocmaps-saved-none">
                <strong>No saved places found</strong>
                <span>No saved places match “{{ search }}”.</span>
              </div>
              <ul v-else class="ocmaps-list">
                <li v-for="place in filteredPlaces" :key="place.id" :class="{ selected: place.id === selectedId }">
                  <button class="ocmaps-row" type="button" @click="focusPlace(place)">
                    <span class="ocmaps-row-pin" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="18" height="18">
                        <path fill="#ea4335" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 11.65 7 11.65S19 14.25 19 9c0-3.87-3.13-7-7-7Z" />
                        <circle cx="12" cy="9" r="2.6" fill="#ffffff" />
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
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" />
                        <path d="m14 6 4 4" />
                      </svg>
                    </button>
                    <button type="button" class="danger" title="Delete place" aria-label="Delete place" @click.stop="deletePlace(place)">
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
                      </svg>
                    </button>
                  </div>
                </li>
              </ul>
            </template>
          </template>
        </div>
        <footer v-if="panelOpen" class="ocmaps-foot">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2h8.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11Z" />
          </svg>
          Saved to <code>Files / Maps / places.json</code>
        </footer>
      </template>

      <form v-else class="ocmaps-form" @submit.prevent="saveDraft">
        <header class="ocmaps-form-head">
          <button type="button" class="ocmaps-icon-btn" aria-label="Back to places" :disabled="saving" @click="cancelEdit">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
          </button>
          <h2>Edit place</h2>
          <button type="button" class="ocmaps-text-btn" :disabled="saving" @click="cancelEdit">Cancel</button>
        </header>

        <div v-if="error" class="ocmaps-alert" role="alert">
          <span>{{ error }}</span>
          <button type="button" aria-label="Dismiss error" @click="error = ''">×</button>
        </div>

        <div class="ocmaps-form-body">
          <label class="ocmaps-field">
            <span>Name</span>
            <input ref="nameInput" v-model="draft.name" type="text" maxlength="120" placeholder="Name of the place" required />
          </label>
          <label class="ocmaps-field">
            <span>Note</span>
            <textarea ref="noteInput" v-model="draft.note" rows="4" maxlength="1000" placeholder="Add a note (optional)" />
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
          <div class="ocmaps-location-row">
            <button type="button" class="ocmaps-locate" :disabled="saving" @click="useMyLocation">
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
                <circle cx="12" cy="12" r="8" />
              </svg>
              Use my current location
            </button>
            <span class="ocmaps-hint">Click the map or drag the pin to fine-tune.</span>
          </div>
        </div>

        <footer class="ocmaps-form-foot">
          <button type="submit" class="ocmaps-btn primary wide" :disabled="saving || !draft.name.trim()">
            {{ saving ? 'Saving…' : 'Save changes' }}
          </button>
        </footer>
      </form>
    </aside>

    <transition name="ocmaps-toast">
      <div v-if="notice" class="ocmaps-toast" role="status">{{ notice }}</div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { computed, createApp, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch, type App as VueApp } from 'vue'
import * as maplibregl from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useClientService, useSpacesStore } from '@opencloud-eu/web-pkg'
import AddPlacePopup from './AddPlacePopup.vue'
import { fetchPlaceSearchResults, MIN_PLACE_QUERY_LENGTH, type PlaceSearchResult } from './placeSearch'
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
const noteInput = ref<HTMLTextAreaElement | null>(null)
const loading = ref(true)
const loadFailed = ref(false)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const settingsOpen = ref(false)
const panelOpen = ref(false)
const lightMap = ref(false)
const places = ref<Place[]>([])
const search = ref('')
const placeResults = ref<PlaceSearchResult[]>([])
const searchingPlaces = ref(false)
const placeSearchError = ref('')
const LIGHT_MAP_KEY = 'ocmaps.lightMap'
const selectedId = ref<string | null>(null)
const editingId = ref<string | null>(null)
const mapError = ref('')
const draft = reactive<DraftPlace>({ name: '', note: '', lat: 21.0285, lng: 105.8542 })

let map: maplibregl.Map | null = null
let mapReady = false
let initialFitDone = false
let noticeTimer: number | undefined
let searchTimer: number | undefined
let addPopup: maplibregl.Popup | null = null
let addPopupApp: VueApp<Element> | null = null
let pendingPlace: { lat: number; lng: number } | null = null
let pendingMarker: maplibregl.Marker | null = null
const placeSearchCache = new Map<string, PlaceSearchResult[]>()
const markers = new Map<string, { marker: maplibregl.Marker; element: HTMLElement }>()
let draftMarker: maplibregl.Marker | null = null

const filteredPlaces = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return places.value
  return places.value.filter((place) => `${place.name} ${place.note}`.toLowerCase().includes(query))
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
    '<svg viewBox="0 0 32 44" width="32" height="44" aria-hidden="true">' +
    '<path class="ocmaps-marker-shadow" d="M16 43.5C16 43.5 28 30.4 28 18A11.8 11.8 0 1 0 4 18c0 12.4 12 25.5 12 25.5Z"/>' +
    '<path class="ocmaps-marker-body" d="M16 42C16 42 27 29.7 27 18A11 11 0 1 0 5 18c0 11.7 11 24 11 24Z"/>' +
    '<circle class="ocmaps-marker-dot" cx="16" cy="18" r="4.1"/>' +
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
      focusPlace(place, false)
    })
    const marker = new maplibregl.Marker({ element, anchor: 'bottom' })
      .setLngLat([place.lng, place.lat])
      .addTo(map)
    markers.set(place.id, { marker, element })
  }

  if (editingId.value) {
    const element = createPinElement(draft.name.trim() || 'New place', true, true)
    draftMarker = new maplibregl.Marker({ element, anchor: 'bottom', draggable: true })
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

function mapPadding(): maplibregl.PaddingOptions {
  if (window.innerWidth <= 760) {
    return { top: 70, right: 40, bottom: Math.round(window.innerHeight * 0.5), left: 40 }
  }
  return { top: 60, right: 70, bottom: 60, left: panelOpen.value ? 420 : 60 }
}

function fitPlace(place: Pick<Place, 'lng' | 'lat'>, maxZoom = 15): void {
  if (!map) return
  map.fitBounds(
    [
      [place.lng, place.lat],
      [place.lng, place.lat]
    ],
    { padding: mapPadding(), maxZoom, duration: 500 }
  )
}

function fitInitialView(): void {
  if (!map || !mapReady || loading.value || initialFitDone) return
  initialFitDone = true
  if (!places.value.length) return
  if (places.value.length === 1) {
    map.jumpTo({ center: [places.value[0].lng, places.value[0].lat], zoom: 13 })
    return
  }
  const bounds = new maplibregl.LngLatBounds()
  for (const place of places.value) bounds.extend([place.lng, place.lat])
  map.fitBounds(bounds, { padding: mapPadding(), maxZoom: 14, duration: 0 })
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
            attribution:
              '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
            maxzoom: 19
          }
        },
        layers: [{ id: 'osm-raster', type: 'raster', source: 'osm' }]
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
      const attribution = map?.getContainer().querySelector('.maplibregl-ctrl-attrib.maplibregl-compact')
      attribution?.classList.remove('maplibregl-compact-show')
      attribution?.removeAttribute('open')
      renderMarkers()
      fitInitialView()
    })
    map.on('click', (event) => {
      const target = event.originalEvent?.target
      if (target instanceof Element && target.closest('.maplibregl-popup')) return
      if (editingId.value) {
        draft.lat = event.lngLat.lat
        draft.lng = event.lngLat.lng
        if (draftMarker) {
          draftMarker.setLngLat([draft.lng, draft.lat])
        } else {
          renderMarkers()
        }
        return
      }
      if (saving.value) return
      openAddPopup(event.lngLat.lat, event.lngLat.lng)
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

function readLightMapSetting(): void {
  try {
    lightMap.value = window.localStorage.getItem(LIGHT_MAP_KEY) === '1'
  } catch {
    lightMap.value = false
  }
}

function resizeNote(): void {
  const el = noteInput.value
  if (!el) return
  el.style.height = 'auto'
  const border = el.offsetHeight - el.clientHeight
  el.style.height = `${Math.max(104, el.scrollHeight + border)}px`
}

watch(
  () => draft.note,
  () => {
    void nextTick(resizeNote)
  }
)

function schedulePlaceSearch(value: string): void {
  if (searchTimer) {
    window.clearTimeout(searchTimer)
    searchTimer = undefined
  }
  placeSearchError.value = ''
  const query = value.trim()
  if (query.length < MIN_PLACE_QUERY_LENGTH) {
    placeResults.value = []
    searchingPlaces.value = false
    return
  }
  const cached = placeSearchCache.get(query.toLowerCase())
  if (cached) {
    placeResults.value = cached
    searchingPlaces.value = false
    return
  }
  searchingPlaces.value = true
  searchTimer = window.setTimeout(() => {
    searchTimer = undefined
    void searchPlaces(query)
  }, 650)
}

async function searchPlaces(query: string): Promise<void> {
  try {
    const parsed = await fetchPlaceSearchResults(query)
    if (search.value.trim() !== query) return
    if (placeSearchCache.size >= 50) placeSearchCache.clear()
    placeSearchCache.set(query.toLowerCase(), parsed)
    placeResults.value = parsed
  } catch {
    if (search.value.trim() !== query) return
    placeResults.value = []
    placeSearchError.value = 'Address search is unavailable right now.'
  } finally {
    if (search.value.trim() === query) searchingPlaces.value = false
  }
}

watch(search, (value) => {
  if (value.trim()) {
    panelOpen.value = true
    closeAddPopup()
  }
  schedulePlaceSearch(value)
})

function chooseSearchResult(result: PlaceSearchResult): void {
  if (saving.value || editingId.value) return
  settingsOpen.value = false
  search.value = ''
  error.value = ''
  openAddPopup(result.lat, result.lng, {
    name: result.name,
    note: result.displayName === result.name ? '' : result.displayName,
    lookup: false
  })
  panelOpen.value = false
  fitPlace({ lat: result.lat, lng: result.lng }, 16)
}

function toggleLightMap(): void {
  lightMap.value = !lightMap.value
  try {
    window.localStorage.setItem(LIGHT_MAP_KEY, lightMap.value ? '1' : '0')
  } catch {
    // Storage can be unavailable in restricted browser contexts.
  }
}

function togglePanel(): void {
  settingsOpen.value = false
  panelOpen.value = !panelOpen.value
}

function onDocumentPointerDown(event: PointerEvent): void {
  if (!panelOpen.value || editingId.value) return
  const target = event.target
  if (target instanceof Element && target.closest('.ocmaps-panel')) return
  panelOpen.value = false
  settingsOpen.value = false
}

function removePendingMarker(): void {
  if (pendingMarker) {
    pendingMarker.remove()
    pendingMarker = null
  }
}

function closeAddPopup(): void {
  const app = addPopupApp
  const popup = addPopup
  addPopupApp = null
  addPopup = null
  pendingPlace = null
  removePendingMarker()
  if (app) app.unmount()
  if (popup) popup.remove()
}

async function savePendingPlace(payload: { name: string; note: string }): Promise<void> {
  const target = pendingPlace
  if (!target) throw new Error('Location is missing.')
  const name = payload.name.trim()
  if (!name) throw new Error('Name cannot be empty.')
  if (
    !Number.isFinite(target.lat) ||
    target.lat < -90 ||
    target.lat > 90 ||
    !Number.isFinite(target.lng) ||
    target.lng < -180 ||
    target.lng > 180
  ) {
    throw new Error('Location is invalid.')
  }
  const now = new Date().toISOString()
  const place: Place = {
    id: newPlaceId(),
    name: name.slice(0, 120),
    note: payload.note.trim().slice(0, 1000),
    lat: target.lat,
    lng: target.lng,
    createdAt: now,
    updatedAt: now
  }
  const next = upsertPlace(places.value, place)
  try {
    await savePlacesFile(clientService, spacesStore, { version: 1, places: next } satisfies PlacesFile)
    places.value = next
    selectedId.value = place.id
    renderMarkers()
    updateMarkerSelection()
    showNotice('Saved to Maps/places.json')
  } catch (e) {
    throw new Error(errorMessage(e))
  }
}

function openAddPopup(
  lat: number,
  lng: number,
  options: { name?: string; note?: string; lookup?: boolean } = {}
): void {
  if (!map || editingId.value || saving.value) return
  closeAddPopup()
  settingsOpen.value = false
  pendingPlace = { lat, lng }
  pendingMarker = new maplibregl.Marker({
    element: createPinElement('New place'),
    anchor: 'bottom'
  })
    .setLngLat([lng, lat])
    .addTo(map)
  const point = map.project([lng, lat])
  const mapWidth = map.getCanvas().clientWidth
  const mapHeight = map.getCanvas().clientHeight
  const aboveMax = point.y - 72
  const belowMax = mapHeight - point.y - 56
  const placeAbove = aboveMax >= 260 || aboveMax >= belowMax
  const anchor: 'bottom' | 'top' = placeAbove ? 'bottom' : 'top'
  const popupMaxHeight = Math.max(110, Math.min(430, placeAbove ? aboveMax : belowMax))
  const popupWidth = 384
  const edge = 12
  const maxLeft = Math.max(edge, mapWidth - edge - popupWidth)
  const left = Math.min(Math.max(point.x - popupWidth / 2, edge), maxLeft)
  const offsetX = Math.round(left + popupWidth / 2 - point.x)
  const host = document.createElement('div')
  host.style.setProperty('--ocmaps-popup-max-height', `${popupMaxHeight}px`)
  const popup = new maplibregl.Popup({
    closeButton: false,
    closeOnClick: false,
    maxWidth: '420px',
    anchor,
    offset: [offsetX, placeAbove ? -48 : 10],
    className: 'ocmaps-popup-wrap'
  })
  popup.setLngLat([lng, lat]).setDOMContent(host).addTo(map)
  addPopup = popup
  popup.on('close', () => {
    if (addPopup === popup) closeAddPopup()
  })
  const app = createApp(AddPlacePopup, {
    lat,
    lng,
    initialName: options.name ?? '',
    initialNote: options.note ?? '',
    lookup: options.lookup !== false,
    save: savePendingPlace,
    onCancel: closeAddPopup,
    onSaved: closeAddPopup
  })
  app.mount(host)
  addPopupApp = app
}

function startEdit(place: Place): void {
  if (saving.value) return
  closeAddPopup()
  settingsOpen.value = false
  editingId.value = place.id
  selectedId.value = place.id
  draft.name = place.name
  draft.note = place.note
  draft.lat = place.lat
  draft.lng = place.lng
  error.value = ''
  renderMarkers()
  updateMapCursor()
  fitPlace(place, 16)
  void nextTick(() => {
    resizeNote()
    nameInput.value?.focus()
  })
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
  const existing = places.value.find((place) => place.id === editing)
  if (!existing) {
    error.value = 'Place no longer exists.'
    return
  }
  const now = new Date().toISOString()
  const place: Place = {
    ...existing,
    name: draft.name.trim(),
    note: draft.note.trim(),
    lat: draft.lat,
    lng: draft.lng,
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
    fitPlace(place, 15)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}

async function deletePlace(place: Place): Promise<void> {
  if (saving.value || !window.confirm(`Delete “${place.name}” from Maps?`)) return
  closeAddPopup()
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
  closeAddPopup()
  selectedId.value = place.id
  updateMarkerSelection()
  if (zoom) fitPlace(place, 15)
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
      fitPlace({ lat: draft.lat, lng: draft.lng }, 16)
    },
    (geoError) => {
      error.value = geoError.message || 'Could not read your location.'
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
  )
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape') return
  if (settingsOpen.value) {
    settingsOpen.value = false
    return
  }
  if (editingId.value && !saving.value) cancelEdit()
}

onMounted(() => {
  readLightMapSetting()
  initMap()
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', resizeNote)
  document.addEventListener('pointerdown', onDocumentPointerDown)
  void loadPlaces()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', resizeNote)
  document.removeEventListener('pointerdown', onDocumentPointerDown)
  if (noticeTimer) window.clearTimeout(noticeTimer)
  if (searchTimer) window.clearTimeout(searchTimer)
  closeAddPopup()
  for (const { marker } of markers.values()) marker.remove()
  markers.clear()
  removeDraftMarker()
  map?.remove()
  map = null
  mapReady = false
})
</script>
