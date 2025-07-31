import AiChat from '@src/sidepanel/components/AiChat'
import Tools from '@src/sidepanel/components/Tools'

export const routesConfig = {
  home: {
    path: '/',
    Component: AiChat,
  },
  tools: {
    path: '/tools',
    Component: Tools,
  },
}
