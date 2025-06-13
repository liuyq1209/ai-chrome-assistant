import React, { useRef, lazy, Suspense, useEffect } from 'react'
import { setUUID, log } from '@ht/xlog'
import { useToolType, useUserInfo } from '@src/common/hooks'
import { useAppSelector } from '@src/store'
import { chatLogo } from '@src/common/images'
import { MessageType } from '@src/common/const'
import GuidePage from './GuidePage'
import AboveNode from './AboveNode'
import Loading from './Loading'
import FooterVersion from './FooterVersion'
import '@ht/chatui/dist/index.css'
import './style.less'

const LazyChatUi = lazy(() => import('@ht/chatui'))

export default () => {
  const { userInfo } = useUserInfo()
  const { isTool } = useToolType()
  const chatUiRef = useRef(null)
  const messageType = useAppSelector((state) => state.aiChat.messageType)

  type TRenderWelcomeReturnType = React.ReactNode &
    React.ForwardRefExoticComponent<any>

  // 动态修改智能体的appkey
  const changeAppKey = (params) => {
    const messageTypeItem = Object.values(MessageType).find(
      (item) => item.value === messageType
    )
    // console.log('-------------messageTypeItem------------------------')
    // console.log(params)
    // console.log(messageTypeItem)
    // console.log(messageType)
    if (messageTypeItem) {
      params.AppKey = messageTypeItem.appKey
    }
    // console.log('-------------messageTypeItem--2---------------------')
    // console.log(params)
    return params
  }

  const onReportLog = (params) => {
    const { id, page_id, page_title, btn_id, btn_title } = params
    if (id) {
      log({
        id,
        page_id,
        page_title,
        btn_id,
        btn_title,
      })
    }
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
      baseUrl() {
        return 'http://agent-proxy.sit.saas.htsc/translate/api/v1'
      },
      // 如果对接泰为hiagent接口，需要设置platform='hiAgent'
      platform: 'hiAgent',
      // 对应泰为智能体的appkey，联系泰为平台获取
      appKey: 'd1191ohsd1bldi1eeq70',

      //问答接口
      send: {
        url: '/chat_query',
        stream: true,
        requestTransfer: (params) => {
          return changeAppKey(params)
        },
      },

      //查询历史详情接口
      history: {
        url: '/get_conversation_messages',
        pageSize: 100,
        requestTransfer: (params) => {
          return changeAppKey(params)
        },
      },
      //点赞点踩接口
      score: {
        url: '/feedback',
        requestTransfer: (params) => {
          return changeAppKey(params)
        },
      },

      //停止生成接口
      stop: {
        url: '/stop_message',
        requestTransfer: (params) => {
          return changeAppKey(params)
        },
      },

      // 历史会话列表
      historyConversation: {
        url: '/get_conversation_list',
        requestTransfer: (params) => {
          return changeAppKey(params)
        },
      },
    },
  }

  useEffect(() => {
    setUUID(userInfo?.username)
  }, [])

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
        renderComposer={isTool ? () => <></> : null}
        onReportLog={onReportLog}
        inputOptions={{
          minRows: 2,
        }}
        composerConfig={{
          aboveNode: <AboveNode chatUiRef={chatUiRef} />,
        }}
        renderFooterVersion={() => <FooterVersion />}
        showStopAnswer={true}
        showToken={false} // 不展示消耗的token数量
        showHallucination={false} // 不展示合规话术
      />
    </Suspense>
  )
}
