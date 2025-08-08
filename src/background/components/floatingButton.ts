import { EFloatButtonActionType, EContentsMessageType } from '@src/common/const'
import toggleSidePanel, { type TMessageSender } from '../utils/toggleSidePanel'

/**
 *
 * @param action 悬浮球的操作类型
 */
export const handleFloatingButtonAction = async (
  message: {
    type: EContentsMessageType.FloatingButton
    data: any
  },
  sender: TMessageSender,
  sendResponse: (response?: any) => void
) => {
  const { data } = message
  const action = data.action

  switch (data.action) {
    case EFloatButtonActionType.OpenPanel:
      // 处理侧边栏面板
      await toggleSidePanel(sender)
      break
    case EFloatButtonActionType.Translate:
      // 处理翻译操作
      console.log('处理翻译操作')
      break
    case EFloatButtonActionType.Screenshot:
      // 处理截图操作
      console.log('处理截图操作')
      break
    case EFloatButtonActionType.Summary:
      // 处理总结操作
      console.log('处理总结操作')
      break
    default:
      console.warn('未知的悬浮球操作:', action)
  }
}
