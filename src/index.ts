import { defineWebApplication } from '@opencloud-eu/web-pkg'
import type { ApplicationInformation, AppMenuItemExtension, Extension } from '@opencloud-eu/web-pkg'
import { urlJoin } from '@opencloud-eu/web-client'
import { computed } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import App from './App.vue'
import mapsIcon from './assets/ocmaps-icon.svg?url'
import '@fontsource/fira-sans/400.css'
import '@fontsource/fira-sans/400-italic.css'
import '@fontsource/fira-sans/600.css'
import '@fontsource/fira-sans/800.css'
import '@fontsource/alfa-slab-one/400.css'
import 'maplibre-gl/dist/maplibre-gl.css'
import './styles.css'

const applicationId = 'maps'
const APP_ICON = { src: mapsIcon }
const APP_COLOR = '#0f766e'

export default defineWebApplication({
  setup() {
    const routes: RouteRecordRaw[] = [
      {
        path: '/',
        name: 'maps-root',
        component: App,
        meta: { authContext: 'user', title: 'Maps' }
      }
    ]

    const extensions = computed<Extension[]>(() => {
      const menuItems: AppMenuItemExtension[] = [
        {
          id: `app.${applicationId}.menuItem`,
          type: 'appMenuItem',
          label: () => 'Maps',
          color: APP_COLOR,
          icon: APP_ICON,
          path: urlJoin(applicationId),
          priority: 16
        }
      ]
      return [...menuItems]
    })

    const appInfo: ApplicationInformation = {
      id: applicationId,
      name: 'Maps',
      icon: APP_ICON,
      color: APP_COLOR
    }

    return { appInfo, routes, extensions }
  }
})
