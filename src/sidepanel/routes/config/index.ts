import { lazy } from 'react'

export const routesConfig = {
  home: {
    path: '/',
    Component: lazy(() => import('@src/sidepanel/components/AiChat')),
  },
  tools: {
    path: '/tools',
    Component: lazy(() => import('@src/sidepanel/components/Tools')),
  },
}
