import React from 'react'
import ChatUi from '@ht/chatui'
import { useToolType } from '@src/hooks'
import GuidePage from './GuidePage'
import FooterVersion from './FooterVersion'
import '@ht/chatui/dist/index.css'
import './style.less'

export default () => {
  const { isTool } = useToolType()

  type TRenderWelcomeReturnType = React.ReactNode &
    React.ForwardRefExoticComponent<any>

  const config = {
    // 租户id：表示当前系统
    appId: 'aorta',

    // 用户id：代表当前系统唯一用户id
    userId: '002332',

    // 场景id
    sceneId: '0',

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

      // 初始引导接口
      init: {
        url: 'https://api.example.com/aorta/operation/api/app/ai/agent/tec/all/AortaAIAgentQuery/queryWelcomeInfo',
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

  const onReportLog = (params) => {
    console.log('----------params----------------')
    console.log(params)
  }

  return (
    <ChatUi
      config={config}
      historyConversation={{}}
      renderWelcome={(props) =>
        (<GuidePage {...props} />) as TRenderWelcomeReturnType
      }
      renderComposer={isTool ? () => <></> : null}
      onReportLog={onReportLog}
      inputOptions={{
        minRows: 2,
      }}
      renderFooterVersion={() => <FooterVersion />}
    />
  )
}
