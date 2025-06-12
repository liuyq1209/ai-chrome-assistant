export const MessageType = {
  START_TRANSLATE: {
    value: 'START_TRANSLATE',
    appKey: 'd1191ohsd1bldi1eeq701',
  }, // 开始翻译
  SUMMARY_PAGE: {
    value: 'SUMMARY_PAGE',
    appKey: 'd1191ohsd1bldi1eeq702',
  }, // 网页总结
  GENERAL_MODE: {
    value: 'GENERAL_MODE',
    appKey: 'd1191ohsd1bldi1eeq70',
  }, // 通用模型
}

export interface TMessage<T> {
  type: string
  data?: T
}
