<template>
  <form class="ocmaps-popup" @submit.prevent="submit">
    <div class="ocmaps-popup-head">
      <span class="ocmaps-popup-title">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path fill="#ea4335" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 11.65 7 11.65S19 14.25 19 9c0-3.87-3.13-7-7-7Z" />
          <circle cx="12" cy="9" r="2.6" fill="#ffffff" />
        </svg>
        Save this place
      </span>
      <button type="button" class="ocmaps-popup-close" aria-label="Close popup" @click="$emit('cancel')">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
    <div class="ocmaps-popup-body">
      <div v-if="error" class="ocmaps-popup-error" role="alert">{{ error }}</div>
      <label class="ocmaps-field">
        <span>Name</span>
        <input ref="nameInput" v-model="name" type="text" maxlength="120" :placeholder="namePlaceholder" required />
      </label>
      <label class="ocmaps-field">
        <span>Note</span>
        <textarea ref="noteInput" v-model="note" rows="3" maxlength="1000" placeholder="Add a note (optional)" />
      </label>
      <div class="ocmaps-popup-meta">
        <span v-if="loading" class="ocmaps-popup-status">
          <span class="ocmaps-spinner ocmaps-spinner-sm" aria-hidden="true" />
          <span>Getting place details…</span>
        </span>
        <span v-else-if="lookupFailed" class="ocmaps-popup-status">Could not find a name here — type one.</span>
        <span class="ocmaps-popup-coords">{{ coords }}</span>
      </div>
    </div>
    <div class="ocmaps-popup-actions">
      <button type="button" class="ocmaps-btn" :disabled="saving" @click="$emit('cancel')">Cancel</button>
      <button type="submit" class="ocmaps-btn primary" :disabled="saving || !name.trim()">
        {{ saving ? 'Saving…' : 'Save place' }}
      </button>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { reverseGeocodePlace } from './placeSearch'
import { formatCoordinates } from './places'

const props = defineProps<{
  lat: number
  lng: number
  initialName?: string
  initialNote?: string
  lookup?: boolean
  save: (payload: { name: string; note: string }) => Promise<void>
}>()

const emit = defineEmits<{ cancel: []; saved: [] }>()

const name = ref(props.initialName ?? '')
const note = ref(props.initialNote ?? '')
const loading = ref(props.lookup === true)
const lookupFailed = ref(false)
const saving = ref(false)
const error = ref('')
const nameInput = ref<HTMLInputElement | null>(null)
const noteInput = ref<HTMLTextAreaElement | null>(null)
let active = true

const namePlaceholder = computed(() => (loading.value ? 'Getting the place name…' : 'Place name'))
const coords = computed(() => formatCoordinates({ lat: props.lat, lng: props.lng }))

function resizeNote(): void {
  const el = noteInput.value
  if (!el) return
  el.style.height = 'auto'
  const border = el.offsetHeight - el.clientHeight
  el.style.height = `${Math.max(88, el.scrollHeight + border)}px`
}

watch(note, () => {
  void nextTick(resizeNote)
})

async function submit(): Promise<void> {
  if (saving.value) return
  const trimmed = name.value.trim()
  if (!trimmed) {
    error.value = 'Name cannot be empty.'
    return
  }
  saving.value = true
  error.value = ''
  try {
    await props.save({ name: trimmed, note: note.value })
    emit('saved')
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
    saving.value = false
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') emit('cancel')
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  void nextTick(() => {
    resizeNote()
    nameInput.value?.focus()
  })
  if (!loading.value) return
  void (async () => {
    const place = await reverseGeocodePlace(props.lat, props.lng)
    if (!active) return
    loading.value = false
    if (!place) {
      lookupFailed.value = true
      return
    }
    if (!name.value.trim()) name.value = place.name
    if (!note.value.trim() && place.displayName && place.displayName !== place.name) note.value = place.displayName
  })()
})

onBeforeUnmount(() => {
  active = false
  window.removeEventListener('keydown', onKeydown)
})
</script>
