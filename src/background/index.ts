/**
 * Service Worker：用来监听事件、发送消息、监听消息、存储数据
 */

import { persistor, store } from '@src/store'
import './checkUpdate'

persistor.subscribe(() => {
  console.log(
    'State changed with: -------------persistor-------------',
    store?.getState()
  )
})

// 点击插件图标以打开侧边栏（sidepanel）
chrome.sidePanel.setPanelBehavior({
  openPanelOnActionClick: true,
})
