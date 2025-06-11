import { useAppSelector } from '@src/store'
import { TAB_TYPE_CONFIG } from '@src/store/aiChat'

export default () => {
  const tabType = useAppSelector((state) => state.aiChat.tabType)

  const isTool = tabType === TAB_TYPE_CONFIG.TOOL.value

  return {
    tabType,
    isTool,
  }
}
