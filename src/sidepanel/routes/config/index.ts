import AiChat from '@src/sidepanel/components/AiChat'
import Tools from '@src/sidepanel/components/Tools'
import Login from '@src/sidepanel/components/Login'

export const routesConfig = {
  home: {
    path: '/',
    Component: AiChat,
  },
  login: {
    path: '/login',
    Component: Login,
  },
  tools: {
    path: '/tools',
    Component: Tools,
  },
}
