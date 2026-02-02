/**
 * 向页面注入脚本
 */

import type { PlasmoCSConfig } from 'plasmo'
import './scripts/injectTranslate' // 添加翻译脚本
import './scripts/webAssistantManager' // 添加 Web Assistant 主管理器
import './scripts/hiddenChatUIHelper' // 添加 HiddenChatUI 访问辅助工具
import './scripts/xzlBzParamsExtract'
import './scripts/diffModalHandler' // 添加 DiffModal 处理脚本

console.log('contents/index: 所有脚本已导入')

export const config: PlasmoCSConfig = {
  matches: ['<all_urls>'],
  all_frames: false // 只在主框架中注入，避免在iframe中重复注入
}

// 监听来自页面的消息
window.addEventListener('message', (event) => {
  // 验证消息来源
  if (event.source !== window) return

  // 检查消息是否是我们期望的格式
  if (event.data && event.data.from === 'agentMarket') {
    console.log('收到来自智能体市场的消息:', event.data)
    const { type, payload } = event.data

    // 将消息转发给 background script
    console.log('contents -> forward to background:', { type, payload })
    chrome.runtime.sendMessage({
      type: type,
      data: payload
    }, (response) => {
      if (chrome.runtime.lastError) {
        console.error('[contents] sendMessage 失败:', chrome.runtime.lastError)
      } else {
        console.log('[contents] sendMessage response:', response)
      }
    })
  }
})