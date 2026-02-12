import AiChat from '@src/sidepanel/components/AiChat'
import SkillsMarket from '@src/tabs/skillsmarket'
import HiAgent from '@src/tabs/hiagent'

export const routesConfig = {
  home: {
    path: '/',
    Component: AiChat,
  },
  skillsMarket: {
    path: '/skills-market',
    Component: SkillsMarket,
  },
  hiAgent: {
    path: '/hi-agent',
    Component: HiAgent,
  }
}