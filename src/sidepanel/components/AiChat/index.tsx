import React, { useRef, lazy, Suspense } from 'react'
import {
  useAppDispatch,
  handleConversationId,
  useAppSelector,
} from '@src/store'
import { useToolType, useUserInfo } from '@src/common/hooks'
import GuidePage from './GuidePage'
import Loading from './Loading'
import FooterVersion from './FooterVersion'
import '@ht/chatui/dist/index.css'
import './style.less'

const LazyChatUi = lazy(() => import('@ht/chatui'))

export default () => {
  const conversationId = useAppSelector((state) => state.aiChat.conversationId)
  const dispatch = useAppDispatch()
  const { userInfo } = useUserInfo()
  const { isTool } = useToolType()
  const chatUiRef = useRef(null)

  type TRenderWelcomeReturnType = React.ReactNode &
    React.ForwardRefExoticComponent<any>

  const onReportLog = (params) => {
    console.log('----------params----------------')
    console.log(params)
  }

  const config = {
    // 标识业务平台
    source: 'chat-component',

    // 开发环境
    isDev: true,

    // 是否联网搜索
    showInternetSearch: false,

    requests: {
      baseUrl: '',

      // 创建会话接口
      init: {
        url: 'http://10.102.92.224:6789/api/v1/create_conversation',
        requestTransfer: () => {
          return {
            UserID: userInfo?.username,
          }
        },
        responseTransfer: (response) => {
          console.log('----------创建会话接口--1-------')
          console.log(response)
          const Conversation = response?.Conversation || {}
          const res = {
            code: '0',
            resultData: {
              conversationId: Conversation?.AppConversationID,
            },
          }
          dispatch(handleConversationId(Conversation?.AppConversationID || ''))
          console.log('----------创建会话接口--2-------')
          console.log(res)
          return res
        },
      },

      // 问答接口 sse走http域名明确，测试环境http://aorta.saasuat.htsc.com.cn:8090，生产环境：https://aorta.htzq.com.cn
      // 根据gethttpbaseurl来拼接 ，aorta-native-bridge需要发版 TODO
      send: {
        url: `http://10.102.92.224:6789/api/v1/chat_query`,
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
        url: 'http://10.102.92.224:6789/api/v1/get_conversation_messages',
        requestTransfer: () => {
          return {
            UserID: userInfo?.username,
            AppConversationID: conversationId,
            Limit: 20,
          }
        },
        responseTransfer: (response) => {
          console.log('----------历史会话列表-1--------')
          console.log(response)
          const res = {
            code: '0',
            resultData: {
              list: response?.Messages || [],
            },
          }

          console.log('----------历史会话列表-2--------')
          console.log(res)
          return res
        },
      },
    },
  }

  return (
    <Suspense fallback={<Loading />}>
      <LazyChatUi
        ref={chatUiRef}
        config={config}
        historyConversation={{}}
        renderWelcome={(props) =>
          (
            <GuidePage {...props} chatUiRef={chatUiRef} />
          ) as TRenderWelcomeReturnType
        }
        renderComposer={isTool ? () => <></> : null}
        onReportLog={onReportLog}
        inputOptions={{
          minRows: 2,
        }}
        renderFooterVersion={() => <FooterVersion />}
      />
    </Suspense>
  )
}
