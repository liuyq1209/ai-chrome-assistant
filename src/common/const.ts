export const MessageType = {
  START_TRANSLATE: 'START_TRANSLATE', // 开始翻译
}

export interface TMessage<T> {
  type: string
  data?: T
}

export const ModelType = {
  general: {
    value: 'http://agent-proxy.sit.saas.htsc/general',
    label: '新建',
  }, // 通用智能体
  pagesummary: {
    value: 'http://agent-proxy.sit.saas.htsc/pagesummary',
    label: '网页总结',
  }, // 网页总结智能体
  translate: {
    value: 'http://agent-proxy.sit.saas.htsc/translate',
    label: '网页翻译',
  }, // 翻译智能体
}
