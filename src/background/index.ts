/**
 * Service Worker：用来监听事件、发送消息
 */
import { EContentsMessageType, MessageType } from '@src/common/const'
import { EIP_CONFIG } from '@src/common/const'
import { handleFloatingButtonAction } from './components/floatingButton'
import { BrowserToolSDK } from './utils/browser-tool-sdk';
import type { BrowserToolSDKOptions } from './utils/browser-tool-sdk';
import { getUserId } from '@src/common/utils/userConfigApi';

// === Browser Tool SDK 相关 ===
let browserToolSDK: BrowserToolSDK | null = null;
let currentUserId: string | null = null;

// Browser Tool SDK 基础配置
const BROWSER_TOOL_SDK_BASE_CONFIG: Omit<BrowserToolSDKOptions, 'clientId'> = {
  serverUrl: 'ws://localhost:8765',
  autoConnect: true,
  autoReconnect: true,
  reconnectDelay: 3000,
  enableLogging: true,
  enableCDP: false
};

// 生成基于用户ID的客户端ID
function generateUserClientId(userId: string): string {
  const randomSuffix = Math.random().toString(36).substr(2, 9);
  return `user_${userId}_${randomSuffix}`;
}

// 初始化Browser Tool SDK
async function initBrowserToolSDK(userId: string) {
  try {
    // 如果已经初始化且用户ID相同，直接返回
    if (browserToolSDK && currentUserId === userId) {
      console.log('🔄 Browser Tool SDK 已初始化，用户ID相同，跳过重新初始化');
      return;
    }

    // 如果已存在SDK但用户ID不同，先断开
    if (browserToolSDK && currentUserId !== userId) {
      console.log('🔄 用户切换，重新初始化Browser Tool SDK');
      await browserToolSDK.disconnect();
      browserToolSDK = null;
    }

    const clientId = generateUserClientId(userId);
    const config: BrowserToolSDKOptions = {
      ...BROWSER_TOOL_SDK_BASE_CONFIG,
      clientId: clientId
    };

    browserToolSDK = new BrowserToolSDK(config);
    currentUserId = userId;

    console.log(`🚀 Browser Tool SDK 初始化成功 - 用户: ${userId}, ClientId: ${clientId}`);
  } catch (error) {
    console.error('❌ Browser Tool SDK 初始化失败:', error);
  }
}

// 清理Browser Tool SDK
async function cleanupBrowserToolSDK() {
  try {
    if (browserToolSDK) {
      await browserToolSDK.disconnect();
      browserToolSDK = null;
      currentUserId = null;
      console.log('🧹 Browser Tool SDK 已清理');
    }
  } catch (error) {
    console.error('❌ Browser Tool SDK 清理失败:', error);
  }
}

// 检查用户登录状态并初始化SDK
async function checkUserLoginAndInit() {
  try {
    console.log('🔍 检查用户登录状态...');
    const userId = await getUserId();

    if (userId) {
      console.log(`👤 发现已登录用户: ${userId}`);
      await initBrowserToolSDK(userId);
    } else {
      console.log('❌ 用户未登录，等待登录后初始化...');
    }
  } catch (error) {
    console.error('❌ 检查用户登录状态失败:', error);
    console.log('⏳ 将通过登录接口监听来初始化SDK...');
  }
}

// 判断是否为Browser Tool消息
function isBrowserToolMessage(message: any): boolean {
  return message.source === 'browserTool';
}

// 监听来自内容脚本的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // 1. 检查是否为Browser Tool相关消息
  if (isBrowserToolMessage(message)) {
    if (!browserToolSDK) {
      console.error('Browser Tool SDK 未初始化，尝试重新检查用户登录状态...');
      // 尝试重新检查用户登录状态
      checkUserLoginAndInit().then(() => {
        if (browserToolSDK) {
          console.log('✅ SDK重新初始化成功，请重试操作');
          sendResponse({ success: true, message: 'SDK已重新初始化，请重试操作' });
        } else {
          sendResponse({ success: false, error: 'Browser Tool SDK 初始化失败，用户可能未登录' });
        }
      }).catch((error) => {
        sendResponse({ success: false, error: `Browser Tool SDK 初始化失败: ${error.message}` });
      });
      return true; // 保持异步响应
    }

    // Browser Tool SDK 已初始化，可以正常使用
    console.log('🔧 Browser Tool SDK 可用，消息:', message);
    sendResponse({ success: true, message: 'Browser Tool SDK 已就绪', clientId: browserToolSDK.id });
    return true; // 保持异步响应
  }

  // 2. 原有功能 - 处理悬浮球的操作
  if (message.type === EContentsMessageType.FloatingButton) {
    handleFloatingButtonAction(message, sender, sendResponse)
    return true
  }

  // 处理取消翻译消息，转发到content script
  if (message.type === MessageType.CANCEL_TRANSLATE) {
    console.log('Background收到CANCEL_TRANSLATE消息，转发到content script')
    if (sender.tab?.id) {
      chrome.tabs.sendMessage(sender.tab.id, {
        type: MessageType.CANCEL_TRANSLATE
      }).catch(error => {
        console.error('转发CANCEL_TRANSLATE消息失败:', error)
      })
    }
    return true
  }

  // 处理开始翻译消息，转发到content script
  if (message.type === MessageType.START_TRANSLATE) {
    console.log('Background收到START_TRANSLATE消息，转发到content script')
    if (sender.tab?.id) {
      chrome.tabs.sendMessage(sender.tab.id, {
        type: MessageType.START_TRANSLATE
      }).catch(error => {
        console.error('转发START_TRANSLATE消息失败:', error)
      })
    }
    return true
  }

  // 处理划词工具栏的操作
  if (message.action) {
    console.log(
      '收到划词工具栏操作:',
      message.action,
      '选中文本:',
      message.text
    )

    switch (message.action) {
      case 'open-panel':
        // 打开侧边栏面板
        chrome.sidePanel.open({ windowId: sender.tab?.windowId })
        break

      case 'summary':
        // 处理总结操作
        handleSummaryAction(message.text, sender.tab?.id)
        break

      case 'translate':
        // 处理翻译操作
        handleTranslateAction(message.text, sender.tab?.id)
        break

      case 'text-condenser':
        // 处理缩写操作
        handleTextOperation(message.text, '缩写', sender.tab?.id)
        break

      case 'text-expander':
        // 处理扩写操作
        handleTextOperation(message.text, '扩写', sender.tab?.id)
        break

      case 'text-polisher':
        // 处理润色操作
        handleTextOperation(message.text, '润色', sender.tab?.id)
        break

      case 'grammar-corrector':
        // 处理修正拼写和语义操作
        handleTextOperation(message.text, '修正拼写和语义', sender.tab?.id)
        break

      case 'CONTINUE_ASK_TO_BACKGROUND':
        // 处理继续问操作
        handleContinueAsk(
          message.question,
          message.originalText,
          message.originalAction,
          message.conversationId,
          sender.tab?.windowId
        )
        break
    }
  }

  return true // 表示异步响应
})

// 处理总结操作
function handleSummaryAction(text: string, tabId?: number) {
  // 这里可以实现总结功能，例如调用AI API进行总结
  console.log('执行总结操作:', text)

  // 示例：向侧边栏发送消息，请求总结
  chrome.runtime.sendMessage({
    type: 'PROCESS_TEXT',
    operation: '总结',
    text: text,
  })
}

// 处理翻译操作
function handleTranslateAction(text: string, tabId?: number) {
  // 这里可以实现翻译功能，例如调用翻译API
  console.log('执行翻译操作:', text)

  // 示例：向侧边栏发送消息，请求翻译
  chrome.runtime.sendMessage({
    type: 'PROCESS_TEXT',
    operation: '翻译',
    text: text,
  })
}

// 处理文本操作（缩写、扩写、润色、修正等）
function handleTextOperation(text: string, operation: string, tabId?: number) {
  console.log(`执行${operation}操作:`, text)

  // 示例：向侧边栏发送消息，请求处理文本
  chrome.runtime.sendMessage({
    type: 'PROCESS_TEXT',
    operation: operation,
    text: text,
  })
}

// 处理继续问操作
async function handleContinueAsk(
  question: string,
  originalText: string,
  originalAction: string,
  conversationId?: string,
  windowId?: number
) {
  console.log(
    '执行继续问操作:',
    question,
    '原文:',
    originalText,
    '原操作:',
    originalAction,
    'conversationId:',
    conversationId
  )

  // 打开侧边栏面板
  if (windowId) {
    await chrome.sidePanel.open({ windowId })

  }

  setTimeout(() => {
    // 向侧边栏发送消息，传递继续问的内容
    chrome.runtime.sendMessage({
      type: 'CONTINUE_ASK_TO_SIDEBAR',
      question: question,
      originalText: originalText,
      originalAction: originalAction,
      conversationId: conversationId,
    }).catch(error => {
      console.log('Failed to send message to sidebar:', error);
    });
  }, 1500)
}

// 从登录响应中提取用户ID的函数
async function extractUserIdFromLogin(details: any): Promise<string | null> {
  try {
    // 首先尝试通过getUserId获取（用户可能已经登录）
    try {
      const existingUserId = await getUserId();
      if (existingUserId) {
        console.log('✅ 通过getUserId获取到用户ID:', existingUserId);
        return existingUserId;
      }
    } catch (userIdError) {
      console.log('⚠️ getUserId调用失败，尝试从登录响应中提取:', userIdError);
    }

    // 方法1：从cookie中提取用户ID (需要根据实际cookie格式调整)
    if (details.responseHeaders) {
      const cookieHeader = details.responseHeaders.find((h: any) =>
        h.name.toLowerCase() === 'set-cookie'
      );
      if (cookieHeader) {
        // 假设cookie中包含userId信息，格式如：userId=12345
        const userIdMatch = cookieHeader.value.match(/userId=([^;]+)/);
        if (userIdMatch) {
          return userIdMatch[1];
        }
      }
    }

    // 方法2：使用tabId作为临时用户标识（如果无法获取真实userId）
    return `tab_${details.tabId}_${Date.now()}`;
  } catch (error) {
    console.error('提取用户ID失败:', error);
    return `fallback_${Date.now()}`;
  }
}

// 监听登录接口调用
chrome.webRequest.onCompleted.addListener(
  async function (details) {
    if (details.url.includes('/gateway/login') && details.statusCode === 200) {
      console.log('检测到登录接口调用:', details)

      // 提取用户ID
      const userId = await extractUserIdFromLogin(details);
      if (userId) {
        console.log(`登录成功，用户ID: ${userId}`);
        // 初始化Browser Tool SDK（如果尚未初始化或用户切换）
        await initBrowserToolSDK(userId);
      }

      chrome.runtime.sendMessage({
        type: 'loginSuccess',
        payload: {
          tabId: details.tabId,
          userId: userId
        },
      })
    }
  },
  { urls: [`${EIP_CONFIG.LOGIN_API}*`] },
  ['responseHeaders'] // 添加这个来获取响应头
)

// 监听登出接口调用
chrome.webRequest.onCompleted.addListener(
  async function (details) {
    if (details.url.includes('gateway/logout')) {
      console.log('检测到登出接口调用:', details)

      // 清理Browser Tool SDK
      await cleanupBrowserToolSDK();

      chrome.runtime.sendMessage({
        type: 'logoutSuccess',
        payload: { tabId: details.tabId },
      })
    }
  },
  { urls: [`${EIP_CONFIG.LOGOUT_API}*`] }
)

// // 监听Wiki登录接口调用
// chrome.webRequest.onCompleted.addListener(
//   function (details) {
//     if (details.url.includes('/dologin.action')) {
//       console.log('检测到Wiki登录接口调用:', details)
//       console.log('Wiki登录响应状态码:', details.statusCode)

//       // 如果状态码是302，说明登录成功
//       if (details.statusCode === 302) {
//         console.log('Wiki登录成功 (302重定向)')
//         chrome.runtime.sendMessage({
//           type: 'wikiLoginSuccess',
//           payload: {
//             tabId: details.tabId,
//             statusCode: details.statusCode,
//             url: details.url
//           },
//         })
//       } else {
//         console.log('Wiki登录可能失败，状态码:', details.statusCode)
//         chrome.runtime.sendMessage({
//           type: 'wikiLoginFailed',
//           payload: {
//             tabId: details.tabId,
//             statusCode: details.statusCode,
//             url: details.url
//           },
//         })
//       }
//     }
//   },
//   { urls: ['http://wiki.htzq.htsc.com.cn/dologin.action*'] }
// )

// Add message listener
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'openSettings') {
    chrome.tabs.create({
      url: `chrome-extension://${chrome.runtime.id}/tabs/settings.html`
    });
  }
});

// === Browser Tool SDK 生命周期事件 ===
// 插件启动时检查用户登录状态
console.log('⚡ 启动Browser Tool SDK初始化检查...');
checkUserLoginAndInit();
