import { useAppSelector, TAB_TYPE_CONFIG } from '@src/store'

export default () => {
  const tabType = useAppSelector((state) => state.aiChat.tabType)

  const isTools = tabType === TAB_TYPE_CONFIG.TOOLS.value

  return {
    tabType,
    isTools,
  }
}
