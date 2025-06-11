import React, { useRef, lazy, Suspense } from 'react'
import { useAppDispatch, useAppSelector } from '@src/store'
import { useToolType, useUserInfo } from '@src/common/hooks'
import { chatLogo } from '@src/common/images'
import GuidePage from './GuidePage'
import AboveNode from './AboveNode'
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
    //租户id：表示当前系统
    appId: 'HtscAiExtension',

    //用户id：代表当前系统唯一用户id
    userId: userInfo?.username,

    robot: {
      logo: chatLogo,
      showMsgLogo: true, // 是否在消息答案左侧展示logo头像，默认不展示
    },
    requests: {
      baseUrl: 'http://10.102.92.224:6789/api/v1',
      // 如果对接泰为hiagent接口，需要设置platform='hiAgent'
      platform: 'hiAgent',
      // 对应泰为智能体的appkey，联系泰为平台获取
      appKey: 'd1191ohsd1bldi1eeq70',

      //问答接口
      send: {
        url: '/chat_query',
        stream: true,
        // messageInterval:30, //前端展示数据帧间隔,默认30
        // headers: { empid: '002332', token: 'token', 'iv-user': '002332', deviceId: 'deviceId' },
      },

      //查询历史详情接口
      history: {
        url: '/get_conversation_messages',
        // headers: { empid: '002332', token: 'token', 'iv-user': '002332', deviceId: 'deviceId' },
        pageSize: 100,
      },
      //点赞点踩接口
      score: {
        url: '/feedback',
        // headers: { empid: '002332', token: 'token', 'iv-user': '002332', deviceId: 'deviceId' },
      },

      //停止生成接口
      stop: {
        url: '/stop_message',
      },

      // 历史会话列表
      historyConversation: {
        url: '/get_conversation_list',
        // headers: { empid: '002332', 'iv-user': '002332', token: 'token', deviceId: 'deviceId' },
      },
    },
  }

  return (
    <Suspense fallback={<Loading />}>
      <LazyChatUi
        navbar={{
          title: 'HTSC AI',
          onCloseButtonClick() {
            chatUiRef.current?.chatContext?.handleNewConversation()
          },
        }}
        ref={chatUiRef}
        config={config}
        historyConversation={{}}
        renderWelcome={(props) =>
          (<GuidePage {...props} />) as TRenderWelcomeReturnType
        }
        renderQuickReplies={() => <AboveNode chatUiRef={chatUiRef} />}
        onReportLog={onReportLog}
        inputOptions={{
          minRows: 2,
        }}
        renderFooterVersion={() => <FooterVersion />}
        showStopAnswer={true}
        showToken={false} // 不展示消耗的token数量
        showHallucination={false} // 不展示合规话术
      />
    </Suspense>
  )
}
