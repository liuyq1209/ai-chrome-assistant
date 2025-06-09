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
import { generateMnemonic } from 'bip39'

console.log(
  'Live now; make now always the most precious time. Now will never come again.'
)

// 点击插件图标以打开侧边栏（sidepanel）
chrome.sidePanel.setPanelBehavior({
  openPanelOnActionClick: true,
})

async function handleBadgeText(tab) {
  const tabId = tab.id
  const prevState = await chrome.action.getBadgeText({ tabId })
  const nextState = prevState === 'ON' ? 'OFF' : 'ON'
  console.log(`action clicked: ${generateMnemonic()}`)
  chrome.action.setBadgeText({
    text: nextState,
    tabId,
  })
}

chrome.action.onClicked.addListener(async (tab) => {
  // tab是当前tab页面的信息
  console.log('--------action------------')
  console.log(tab)
  await handleBadgeText(tab)
})
