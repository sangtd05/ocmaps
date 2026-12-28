# ocmaps

OpenCloud extension for saving personal places on a map. The extension is a static frontend: there is no backend and no tracking. Places are stored as plain JSON in the user's OpenCloud Files at `/Maps/places.json`.

![Maps Screenshot](picture.png)

## Features

- Full-page OpenCloud app in the application menu (app id `maps`).
- Interactive map with OpenStreetMap raster tiles.
- Calino/blog-inspired theme: Fira Sans + Alfa Slab One, warm cream/terracotta palette in light mode and the Calino dark palette (`#1f1e1d` / `#262523` / `#1a8fe3`) following OpenCloud's colour scheme.
- Map settings (gear in the header) with a persisted **Light map** switch to keep map tiles bright while the interface is in dark mode.
- The **Maps** panel starts collapsed to its header and search bar; click the arrow or focus the search to expand the saved places list. Clicking anywhere outside the panel collapses it again; use the arrow to collapse it directly too.
- Search saved places locally and search addresses/places worldwide via OpenStreetMap Nominatim; choosing a result pins it on the map and opens the save popup.
- Left-click any point on the map to drop a red pin and open a save popup. The place name and address are filled automatically by OpenStreetMap Nominatim reverse geocoding, and can be edited along with an optional note before saving. The popup is wider and sized to fit the available space around the clicked point.
- Edit or delete saved places, and re-center the map on them.
- Storage in `/Maps/places.json` inside the personal space; the `/Maps` folder and file are created on first save/read.

## Storage format

```json
{
  "version": 1,
  "places": [
    {
      "id": "f4a7d3b2-…",
      "name": "Coffee shop",
      "lat": 21.0285,
      "lng": 105.8542,
      "note": "Quiet upstairs",
      "createdAt": "2026-12-26T00:00:00.000Z",
      "updatedAt": "2026-12-26T00:00:00.000Z"
    }
  ]
}
```

## Install in OpenCloud

1. Build or download `ocmaps-<version>.zip` from a release.
2. Extract the zip so `maps/manifest.json` and the entrypoint named by the manifest exist in `config/opencloud/apps/maps/`.
3. OpenCloud CSP must allow the tile host in `img-src` and `connect-src` (`https://tile.openstreetmap.org/` is already in the default CSP shipped with this deployment). Address search also needs `https://nominatim.openstreetmap.org/` in `connect-src`.
4. Place searches and reverse lookups are sent to the public OpenStreetMap Nominatim service; saved places never leave your OpenCloud.
5. Restart the OpenCloud container (`podman restart opencloud_opencloud_1`) and hard-reload the browser.
6. The **Maps** item appears in the application menu. On first use, the extension reads or creates `/Maps/places.json` in the personal Files space.

No `apps.yaml` entry is required unless configuration overrides are added later.

## Development

```sh
pnpm install --frozen-lockfile
pnpm check:types
pnpm test
pnpm build
bash scripts/package.sh
```

`scripts/package.sh` produces `release/ocmaps-<version>.zip`, `sha256sum.txt` and `md5sum.txt`. The zip has a single top-level `maps/` folder and copies the entrypoint named by `dist/manifest.json`, including when Vite emits it at the dist root.

## Layout

- `src/index.ts` — OpenCloud application registration, menu item, route.
- `src/App.vue` — map, place sidebar, add/edit/delete UI.
- `src/places.ts` — places file schema, validation and list helpers.
- `src/storage.ts` — WebDAV integration using the host `useClientService` and `useSpacesStore`; creates `/Maps` and reads/writes `/Maps/places.json`.
- `src/styles.css` — app styles and marker styles.
- `src/assets/ocmaps-icon.svg` — full-colour map pin menu icon.
- `tests/places.spec.ts` — schema and list tests.
