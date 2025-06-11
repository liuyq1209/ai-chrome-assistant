export const getChatUiConfig = (userId) => {
  return {
    // 用户id：代表当前系统唯一用户id
    userId,

    // 标识业务平台
    source: 'chat-component',

    // 开发环境
    isDev: true,

    // 是否联网搜索
    showInternetSearch: false,

    // 接口请求 method默认post
    requests: {
      /**
       * 基础URL前缀
       */
      baseUrl: '',

      // 创建会话接口
      init: {
        url: 'http://10.102.92.224:6789/api/v1/create_conversation',
        method: 'POST',
        headers: {},
        requestTransfer: (params) => {
          return {
            uuid: params.uuid,
          }
        },
        responseTransfer: (response) => {
          console.log('内部知识库数据：-------------------', response)
          return response
        },
      },

      // 问答接口 sse走http域名明确，测试环境http://aorta.saasuat.htsc.com.cn:8090，生产环境：https://aorta.htzq.com.cn
      // 根据gethttpbaseurl来拼接 ，aorta-native-bridge需要发版 TODO
      send: {
        url: `https://api.example.com/aorta/operation/api/ai/app/HiAgentAIChat`,
        stream: true,
        type: 'http',
      },

      // 查询历史接口
      history: {
        url: 'https://api.example.com/aorta/operation/api/app/ai/agent/tec/all/AortaAIAgentQuery/queryHistoryMessagesInConversation',
        type: 'http',
      },
      // 点赞点踩接口
      score: {
        url: 'https://api.example.com/aorta/operation/api/app/ai/agent/tec/all/AortaAIAgentCmd/likeOrDislikeAMessage',
        type: 'http',
      },

      // 停止生成接口
      stop: {
        url: 'https://api.example.com/aorta/operation/api/app/ai/agent/tec/all/AortaAIAgentCmd/stopGeneratingAnswerAortaAI',
        type: 'http',
      },

      // 历史会话列表
      historyConversation: {
        url: 'https://api.example.com/aorta/operation/api/app/ai/agent/tec/all/AortaAIAgentQuery/queryHistoryConversations',
        type: 'http',
      },
    },
  }
}
