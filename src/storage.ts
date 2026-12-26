import { useClientService, useSpacesStore } from '@opencloud-eu/web-pkg'
import type { SpaceResource } from '@opencloud-eu/web-client'
import {
  emptyPlacesFile,
  parsePlacesFile,
  serializePlacesFile,
  type PlacesFile
} from './places'

export const MAPS_FOLDER = '/Maps'
export const PLACES_PATH = '/Maps/places.json'

type ClientService = ReturnType<typeof useClientService>
type SpacesStore = ReturnType<typeof useSpacesStore>

function statusOf(error: unknown): number | undefined {
  const candidate = error as {
    statusCode?: number
    status?: number
    response?: { status?: number }
  }
  return candidate?.statusCode ?? candidate?.response?.status ?? candidate?.status
}

async function toArrayBuffer(value: unknown): Promise<ArrayBuffer> {
  if (value instanceof ArrayBuffer) return value
  if (ArrayBuffer.isView(value)) {
    const view = value as ArrayBufferView
    return view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength) as ArrayBuffer
  }
  if (value instanceof Blob) return await value.arrayBuffer()
  return new ArrayBuffer(0)
}

function textToArrayBuffer(text: string): ArrayBuffer {
  const bytes = new TextEncoder().encode(text)
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
}

export async function getPersonalSpace(
  clientService: ClientService,
  spacesStore: SpacesStore
): Promise<SpaceResource> {
  if (!spacesStore.spacesInitialized) {
    await spacesStore.loadSpaces({ graphClient: clientService.graphAuthenticated })
  }
  let space = spacesStore.spaces.find((item) => item.driveType === 'personal')
  if (!space) {
    await spacesStore.loadSpaces({ graphClient: clientService.graphAuthenticated })
    space = spacesStore.spaces.find((item) => item.driveType === 'personal')
  }
  if (!space) throw new Error('Personal space is not available')
  return space
}

export async function ensureMapsFolder(
  space: SpaceResource,
  clientService: ClientService
): Promise<void> {
  try {
    await clientService.webdav.listFiles(space, { path: MAPS_FOLDER }, { depth: 0 })
    return
  } catch (error) {
    if (statusOf(error) !== 404) throw error
  }
  try {
    await clientService.webdav.createFolder(space, { path: MAPS_FOLDER, fetchFolder: false })
  } catch (error) {
    const status = statusOf(error)
    if (status !== 405 && status !== 409) throw error
  }
}

export async function loadPlacesFile(
  clientService: ClientService,
  spacesStore: SpacesStore
): Promise<PlacesFile> {
  const space = await getPersonalSpace(clientService, spacesStore)
  await ensureMapsFolder(space, clientService)
  let response: { body?: unknown }
  try {
    response = await clientService.webdav.getFileContents(
      space,
      { path: PLACES_PATH },
      { responseType: 'arraybuffer' }
    )
  } catch (error) {
    if (statusOf(error) === 404) return emptyPlacesFile()
    throw error
  }
  const text = new TextDecoder().decode(await toArrayBuffer(response.body))
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error(`${PLACES_PATH} is not valid JSON`)
  }
  return parsePlacesFile(parsed)
}

export async function savePlacesFile(
  clientService: ClientService,
  spacesStore: SpacesStore,
  file: PlacesFile
): Promise<void> {
  const space = await getPersonalSpace(clientService, spacesStore)
  await ensureMapsFolder(space, clientService)
  await clientService.webdav.putFileContents(space, {
    path: PLACES_PATH,
    content: textToArrayBuffer(serializePlacesFile(file)),
    overwrite: true
  })
}
