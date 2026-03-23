# Web助手 Chrome 插件架构设计文档

## 1. 前端框架选型

### 1.1 核心框架

项目采用 **Plasmo** 框架构建 Chrome 扩展。Plasmo 是专门为 Chrome 扩展开发设计的框架，相比传统的 webpack/vite 配置方案，提供了开箱即用的 React 支持、TypeScript 集成、以及对 content script、side panel 等扩展场景的原生支持。

主要技术栈：

- **Plasmo**：扩展开发框架，处理构建、manifest 生成等工作
- **React 18**：UI 组件化开发
- **TypeScript**：类型安全
- **Redux + Redux Persist**：状态管理及持久化
- **@ht/chatui**：平台沉淀的 AI 对话组件库

### 1.2 目录结构

```
src/
├── background/          # Service Worker 后台脚本
│   ├── index.ts       # 主入口，处理消息分发
│   ├── components/    # 悬浮球操作处理
│   └── utils/         # BrowserToolSDK、侧栏控制等工具
├── contents/           # Content Script（注入到网页）
│   ├── index.ts       # 入口
│   ├── components/     # Shadow DOM 中的 UI 组件
│   │   ├── HiddenChatUI/     # 隐藏的 SCK 实例
│   │   ├── SelectionBar/     # 划词工具栏
│   │   ├── FloatButton/      # 悬浮球
│   │   └── AIProcessModal/   # AI 处理弹窗
│   └── scripts/       # 核心逻辑脚本
│       ├── webAssistantManager.ts  # 统一管理器
│       └── injectTranslate.ts      # 翻译注入逻辑
├── sidepanel/          # 侧边栏面板
│   ├── App.tsx
│   ├── components/AiChat/   # 侧栏中的 AI 聊天组件
│   └── routes/              # 路由配置
├── common/              # 公共模块
│   ├── actions/         # FEAction 定义
│   ├── hooks/           # React Hooks
│   └── utils/           # 工具函数
└── config/              # 配置
    ├── aiChatConfig.tsx  # SCK 组件配置
    └── menuItems.ts      # 菜单项配置
```

---

## 2. 侧栏与 Content Script 的事件通信

### 2.1 通信基础

Chrome 扩展的 background script 充当各模块之间的消息中枢。项目中定义了统一的消息类型常量：

```typescript
// src/common/const.ts
export const MessageType = {
  START_TRANSLATE: 'START_TRANSLATE',
  CANCEL_TRANSLATE: 'CANCEL_TRANSLATE',
  INSERT_DOM: 'INSERT_DOM',
  CONTINUE_ASK_TO_BACKGROUND: 'CONTINUE_ASK_TO_BACKGROUND',
}

export enum EContentsMessageType {
  SelectionBar = 'SelectionBar',
  FloatingButton = 'FloatingButton',
}
```

### 2.2 消息流转机制

以"翻译此页面"功能为例，消息流转如下：

```
用户点击悬浮球翻译按钮
        ↓
contentScript 发送消息
chrome.runtime.sendMessage({ type: 'FloatingButton', data: { action: '翻译' } })
        ↓
background/index.ts 监听并处理
handleFloatingButtonAction() 根据 action 类型分发
        ↓
如果是翻译操作，向当前 tab 的 content script 转发
chrome.tabs.sendMessage(tabId, { type: MessageType.START_TRANSLATE })
        ↓
contentScript 中的 injectTranslate.ts 接收消息
handleStartTranslate() 开始执行翻译逻辑
```

### 2.3 background 的核心职责

background script (`src/background/index.ts`) 主要承担以下职责：

1. **消息路由**：接收来自 content script 和 sidepanel 的消息，根据消息类型分发到不同处理器
2. **BrowserToolSDK 生命周期管理**：根据用户登录状态初始化/清理 SDK
3. **登录态监听**：通过 `webRequest` API 监听 EIP、Wiki 等系统的登录/登出接口
4. **跨域请求转发**：某些需要额外权限的操作（如截图）由 background 代理执行

---

## 3. 影子 SCK 实例方案

### 3.1 问题背景

侧栏中集成了完整的 AI 对话能力（使用 `@ht/chatui` 组件库，简称 SCK）。但在划词场景下，用户触发 AI 操作时侧栏可能并未打开，无法直接复用侧栏中的 SCK 实例。

### 3.2 解决方案：Shadow SCK

在 content script 中创建了一个"影子"SCK 实例，完整代码位于 `src/contents/components/HiddenChatUI/index.tsx`：

```typescript
const HiddenChatUI = forwardRef<HiddenChatUIRef, HiddenChatUIProps>(({ selectedText, textOperation }, ref) => {
  const chatUiRef = useRef<any>(null)
  const actions = getAllActions()
  const [config, setConfig] = useState(defaultConfig)

  // 暴露给父组件的方法
  useImperativeHandle(ref, () => ({
    get chatContext() {
      return chatUiRef.current?.chatContext
    },
    onSend: async (type, content, options, attachments) => {
      return await chatUiRef.current.chatContext.onSend(type, content, {
        ...options,
        extendParams: {
          ...options.extendParams,
          hideConversation: true,  // 隐藏对话记录，单次交互
        }
      }, attachments)
    }
  }), [])
  // ...
})
```

### 3.3 组件挂载与管理

HiddenChatUI 组件由 `WebAssistantManager` 统一管理，位于 `src/contents/scripts/webAssistantManager.ts`：

```typescript
class WebAssistantManager {
  private hiddenChatUIContainer: HTMLDivElement | null = null
  private hiddenChatUIRoot: Root | null = null
  private hiddenChatUIRef: React.RefObject<HiddenChatUIRef> = React.createRef()

  // 初始化隐藏的 ChatUI 实例
  private initHiddenChatUI(): void {
    this.hiddenChatUIRoot = createRoot(this.hiddenChatUIContainer)
    this.hiddenChatUIRoot.render(
      React.createElement(HiddenChatUI, {
        ref: this.hiddenChatUIRef,
        selectedText: this.selectedText,
      })
    )
  }

  // 对外暴露的调用接口
  public async callHiddenChatUIOnsend(type, content, options, attachments) {
    const chatUIRef = this.getHiddenChatUIRef()
    return await chatUIRef.chatContext.onSend(type, content, options, attachments)
  }
}
```

### 3.4 解决的问题

1. **侧栏未打开时可用**：划词触发 AI 操作时无需先打开侧栏
2. **独立的对话上下文**：通过 `hideConversation: true` 参数确保每次交互都是独立的，不污染侧栏的会话历史
3. **统一的 action 机制**：影子 SCK 复用了与侧栏相同的 `actions` 配置，行为一致

---

## 4. FEAction 前端交互设计（初版）

### 4.1 设计思路

传统的 AI 交互模式是"请求 → 响应 → 展示"。但在划词场景下，我们需要更细粒度的控制：AI 返回的流式数据需要实时更新到页面的 DOM 元素上（如翻译结果的插入）。

FEAction 的设计将"如何处理 AI 响应"的逻辑从组件中抽离出来，形成可复用的 action 函数。

### 4.2 实现结构

```typescript
// src/common/actions/index.ts
export interface BaseAction {
  name: string;
  handler: (...args: any[]) => void;
  description?: string;
}

// 划词工具栏数据更新 action
export const createUpdateModalDataAction = (): BaseAction => ({
  name: 'updateModalData',
  handler: async (response: any) => {
    // 处理流式消息拼接
    if (response?.list && Array.isArray(response.list)) {
      const streamTexts = response.list
        .filter((item) => item.content?.text)
        .map((item) => item.content.text)

      const concatenatedText = streamTexts.join('')

      // 通过 webAssistantManager 更新 AIProcessModal
      if (window.webAssistantManager) {
        window.webAssistantManager.updateAIProcessModalData(
          concatenatedText,
          response.endFlag || false
        )
      }
    }
  }
})
```

### 4.3 翻译 Action 示例

`src/common/actions/translationActions.ts` 中的 `createInsertDomAction` 负责处理翻译完成后的 DOM 插入：

```typescript
export const createInsertDomAction = (): BaseAction => ({
  name: 'insertDom',
  handler: async (response: any, group: any[]) => {
    if (response.endFlag && response.list) {
      // 尝试解析新格式（JSON 数组）
      for (const item of response.list) {
        if (item.content?.text) {
          try {
            const textArray = JSON.parse(item.content.text)
            if (Array.isArray(textArray)) {
              results.push(...textArray)
              useNewFormat = true
            }
          } catch {
            // JSON 解析失败，使用旧格式（### 分隔）
            break
          }
        }
      }

      if (useNewFormat) {
        handleInsertDom(results)  // 插入翻译结果到页面
      } else {
        // 旧格式兼容处理
        const concatenatedText = response.list.map(...).join('')
        const results = concatenatedText.split('###')
        handleInsertDom(results)
      }
    }
  }
})
```

### 4.4 action 注册与调用

所有 action 统一注册，通过 `getAllActions()` 导出给 SCK 组件使用：

```typescript
export const getAllActions = (): BaseAction[] => [
  ...getTranslationActions(),
  createUpdateModalDataAction()
]
```

---

## 5. FEAction 第二版：WebSocket 通信机制

### 5.1 需求升级

初版 FEAction 只能处理"AI 响应完成后的处理"。但在大模型执行过程中（如 AI 正在阅读页面、执行代码），我们可能需要：

- AI 能够获取当前页面的 DOM 结构
- AI 能够操作页面元素（点击、输入、滚动）
- AI 能够执行截图等操作

这需要一个双向通信机制，让外部服务（Browser Tool Server）能够实时调用插件的页面操作能力。

### 5.2 BrowserToolSDK 架构

`src/background/utils/browser-tool-sdk.ts` 实现了一个完整的 SDK：

```typescript
export class BrowserToolSDK {
  private ws: WebSocket | null = null
  private clientId: string

  // WebSocket 连接管理
  async connect(): Promise<void> {
    this.ws = new WebSocket(this.serverUrl)

    this.ws.onopen = () => {
      this.register()  // 注册到服务器，声明能力
    }

    this.ws.onmessage = (event) => {
      this.handleServerMessage(JSON.parse(event.data))
    }
  }

  private register(): void {
    this.send({
      type: 'register',
      clientId: this.clientId,
      clientType: 'browser_tool_sdk',
      capabilities: [
        'get_page_info',
        'simulate_user_action',
        'execute_code',
        'manage_tabs',
        'cdp_real_hardware_events'
      ]
    })
  }
}
```

### 5.3 消息处理与分发

```typescript
private async handleServerMessage(message: WebSocketMessage): Promise<void> {
  if (message.type === 'request' && message.action) {
    // 将 MCP 工具名转换为内部方法名
    const internalAction = action.startsWith('browser_')
      ? action.replace('browser_', '')
      : action

    const result = await this.handleActionRequest(
      internalAction,
      message.params,
      message.targetTabId
    )

    this.send({
      id: message.id,
      type: 'response',
      success: true,
      result,
      wsSessionId: message.wsSessionId
    })
  }
}
```

### 5.4 支持的操作类型

SDK 将操作分为三类：

**页面信息获取**
```typescript
async getPageInfo(tabId, params): Promise<PageInfo>
// 返回 title, url, domain, viewport, scrollPosition, text, dom
```

**用户操作模拟**
```typescript
async executeUserAction(tabId, actionType, params)
// click, input, scroll, form_fill, navigate, open_tab, close_tab, switch_tab
```

**代码执行**
```typescript
async executeCodeAction(tabId, codeType, params)
// screenshot, execute_script, send_request
```

### 5.5 CDP 真实硬件事件

对于需要绕过 JavaScript 的场景（如 React 受控组件），SDK 提供了基于 Chrome Debugger Protocol 的实现：

```typescript
private async cdpRealClick(tabId, selector, coordinates): Promise<ActionResult> {
  const debuggee = { tabId }

  await chrome.debugger.attach(debuggee, '1.2')
  await chrome.debugger.sendCommand(debuggee, 'Runtime.enable')
  await chrome.debugger.sendCommand(debuggee, 'DOM.enable')

  // 通过 DOM.querySelector 查找元素
  // DOM.getBoxModel 获取位置
  // Input.dispatchMouseEvent 发送真实鼠标事件

  await chrome.debugger.detach(debuggee)
}
```

### 5.6 SDK 生命周期管理

在 background 中根据用户登录状态管理 SDK 实例：

```typescript
// src/background/index.ts
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.userInfo) {
    const newUserInfo = changes.userInfo.newValue
    const oldUserInfo = changes.userInfo.oldValue

    if (!oldUserInfo && newUserInfo) {
      // 登录：初始化 SDK
      initBrowserToolSDK(userId)
    } else if (oldUserInfo && !newUserInfo) {
      // 登出：清理 SDK
      cleanupBrowserToolSDK()
    }
  }
})
```

---

## 6. 其他架构设计要点

### 6.1 Shadow DOM 隔离

content script 中所有 UI 组件都运行在 Shadow DOM 中：

```typescript
// src/contents/scripts/webAssistantManager.ts
private createMainContainer(): void {
  this.mainContainer = document.createElement('div')
  this.mainContainer.id = 'web-assistant-main-container'

  this.shadowRoot = this.mainContainer.attachShadow({ mode: 'open' })

  // 样式通过 style.textContent 注入
  const style = document.createElement('style')
  style.textContent = this.getStyles() + '\n' + styleTextList.join('\n')
  this.shadowRoot.appendChild(style)

  document.body.appendChild(this.mainContainer)
}
```

**好处**：
- 样式隔离，不会被页面原有 CSS 影响
- 避免与页面脚本冲突
- z-index 等层级控制更简单

### 6.2 统一管理器模式

`WebAssistantManager` 作为 content script 的核心管理器：

- 统一管理所有 UI 组件的生命周期
- 处理事件监听（鼠标、选择、滚动等）
- 协调各组件之间的交互
- 提供对外的调用接口

这种模式避免了各组件之间的直接耦合，所有通信都通过管理器中转。

### 6.3 状态持久化

使用 `chrome.storage.local` 和 `Redux Persist` 实现状态持久化：

```typescript
// src/store/index.ts
const persistConfig = {
  key: 'root',
  storage: createEngine(chrome.storage.local.get, chrome.storage.local.set),
  whitelist: ['user', 'settings']
}
```

关键数据（用户信息、悬浮球位置、禁用站点列表等）会在插件重启后恢复。

### 6.4 登录态联动

background 监听多个登录接口，实现跨系统的登录态同步：

```typescript
// 监听 EIP 登录
chrome.webRequest.onCompleted.addListener(
  (details) => {
    if (details.url.includes('/gateway/login')) {
      chrome.runtime.sendMessage({ type: 'loginSuccess' })
    }
  },
  { urls: [`${EIP_CONFIG.LOGIN_API}*`] }
)

// 监听 Wiki 登录
chrome.webRequest.onBeforeRedirect.addListener(
  (details) => {
    if (details.url.includes('dologin.action')) {
      chrome.runtime.sendMessage({ type: 'wikiLoginSuccess' })
    }
  },
  { urls: ['http://wiki.htzq.htsc.com.cn/dologin.action*'] }
)
```

### 6.5 滚动监听与定位

划词工具栏和 AI 处理弹窗需要跟随页面滚动重新定位：

```typescript
private enableScrollListener(): void {
  window.addEventListener('scroll', this.scrollHandler, { passive: true })
  document.addEventListener('scroll', this.scrollHandler, { passive: true })
  this.addScrollListenerToAllScrollableElements()
}

// 定位时需要考虑滚动偏移
const scrollX = window.pageXOffset || document.documentElement.scrollLeft
const scrollY = window.pageYOffset || document.documentElement.scrollTop

let left = rect.left + scrollX
let top = rect.bottom + scrollY + offsetY
```

---

## 7. 总结

本文档介绍了 Web 助手 Chrome 插件的核心架构设计：

1. **框架选型**：基于 Plasmo + React + TypeScript 的现代扩展开发方案
2. **消息通信**：以 background 为中枢的星型消息架构
3. **影子 SCK**：解决侧栏未打开时的 AI 交互问题
4. **FEAction 机制**：将 AI 响应处理逻辑模块化
5. **WebSocket 增强**：支持大模型执行过程中的实时页面操作
6. **Shadow DOM 隔离**：保证 UI 组件与宿主页面的独立性

这些设计决策都是围绕"在网页中无缝集成 AI 能力"这一核心目标展开的。
