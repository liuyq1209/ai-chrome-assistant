export enum MessageType {
  START_TRANSLATE = 'START_TRANSLATE', // 开始翻译
  EXTENSION_UPDATE = 'EXTENSION_UPDATE', // 插件更新
  STOP_UPDATE_NOTIFICATION = 'STOP_UPDATE_NOTIFICATION', // 停止插件更新通知
}

export interface ILatestVersionInfo {
  title: string
  description: string
  version: string
  downloadUrl: string // http://your-domain.com/your-extension.crx
}

export interface TMessage<T> {
  type: string
  data?: T
}
