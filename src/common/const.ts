
export const MessageType = {
  START_TRANSLATE: 'START_TRANSLATE', // 开始翻译
  CANCEL_TRANSLATE: 'CANCEL_TRANSLATE', // 取消翻译
  TRANSLATION_STATE_CHANGED: 'TRANSLATION_STATE_CHANGED', // 翻译状态变化
  CREATE_CONVERSATION: 'CREATE_CONVERSATION', // 创建会话
  BATCH_TRANSLATE: 'BATCH_TRANSLATE', // 批量翻译
  SINGLE_TRANSLATE: 'SINGLE_TRANSLATE', // 单个翻译
  CHECK_CONTENT_SCRIPT: 'CHECK_CONTENT_SCRIPT', // 检查content_script是否加载
  INSERT_DOM: 'INSERT_DOM', // 插入DOM
  CONTINUE_ASK_TO_BACKGROUND: 'CONTINUE_ASK_TO_BACKGROUND', // 发送到 background script 的继续问事件
  CONTINUE_ASK_TO_SIDEBAR: 'CONTINUE_ASK_TO_SIDEBAR', // 从 background script 发送到 sidebar 的继续问事件
}

export interface TMessage<T> {
  type: string
  data?: T
}

/**
 * 插件用到的所有服务旧的 hiagnet-api 网关地址，现已废弃
 */
// const API_GATE_WAY =
//   'http://168.63.65.40:8090/sourcemap-analyzer/htsc-ai-extension' // 测试环境api网关

// export const SERVERS_CONFIG = {
//   LOGIN_PRD: `${API_GATE_WAY}/gw-server/prd`,
//   LOGIN_DEV: `${API_GATE_WAY}/gw-server/dev`,
//   AGENT_TRANSLATE: `${API_GATE_WAY}/agent-server/translate`,
//   CI_SERVER: `${API_GATE_WAY}/ci-server`,
// }
/**
 * EIP 登录相关配置
 */
export const EIP_CONFIG = (() => {
  const env = process.env.PLASMO_TAG;
  if (env === 'eiplite') {
    return {
      BASE_URL: 'https://eiplite.htsc.com.cn',
      LOGIN_PAGE: 'https://eiplite.htsc.com.cn',
      LOGIN_API: 'https://eiplite.htsc.com.cn/gateway/login',
      LOGOUT_API: 'https://eiplite.htsc.com.cn/gateway/logout',
      AUTH_API: 'https://eiplite.htsc.com.cn/gateway/my',
      TOKEN_NAME: 'EIPGW-TOKEN',
    };
  } else if (env === 'prod') {
    return {
      BASE_URL: 'http://eip.htsc.com.cn',
      LOGIN_PAGE: 'http://eip.htsc.com.cn',
      LOGIN_API: 'http://eip.htsc.com.cn/gateway/login',
      LOGOUT_API: 'http://eip.htsc.com.cn/gateway/logout',
      AUTH_API: 'http://eip.htsc.com.cn/gateway/my',
      TOKEN_NAME: 'EIPGW-TOKEN',
    };
  } else {
    return {
      BASE_URL: 'http://eipsit.htsc.com.cn',
      LOGIN_PAGE: 'http://eipsit.htsc.com.cn',
      LOGIN_API: 'http://eipsit.htsc.com.cn/gateway/login',
      LOGOUT_API: 'http://eipsit.htsc.com.cn/gateway/logout',
      AUTH_API: 'http://eipsit.htsc.com.cn/gateway/my',
      TOKEN_NAME: 'EIPGW-TOKEN',
    };
  }
})()


/**
 * 悬浮球操作类型
 */
export enum EFloatButtonActionType {
  Translate = '翻译',
  Screenshot = '截图',
  Summary = '总结',
  OpenPanel = '打开侧边栏面板',
  XzlParamExtract = '新涨乐标注参数提取',
}

/**
 * contents中的消息类型
 */
export enum EContentsMessageType {
  SelectionBar = 'SelectionBar',
  FloatingButton = 'FloatingButton',
  ScreenShot = 'ScreenShot',
}
