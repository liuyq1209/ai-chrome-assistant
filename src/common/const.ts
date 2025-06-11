export enum MessageType {
  START_TRANSLATE = 'START_TRANSLATE', // 开始翻译
}

export interface TMessage<T> {
  type: string
  data?: T
}
