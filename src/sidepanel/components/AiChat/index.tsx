import React, { useRef, lazy, Suspense, useEffect } from 'react'
import { setUUID, log } from '@ht/xlog'
import { useUserInfo, useAiChat } from '@src/common/hooks'
import { ModelType } from '@src/common/const'
import { useAppDispatch } from '@src/store'
import GuidePage from './GuidePage'
import AboveNode from './AboveNode'
import FooterVersion from './FooterVersion'
import Loading from './Loading'
import HistoryListItem from './HistoryListItem'
import '@ht/chatui/dist/index.css'
import './style.less'

const LazyChatUi = lazy(() => import('@ht/chatui'))

export default () => {
  const { userInfo } = useUserInfo()
  const chatUiRef = useRef(null)
  const dispatch = useAppDispatch()
  const { modelType, isPagesummary, htmlContent } = useAiChat()

  type TRenderWelcomeReturnType = React.ReactNode &
    React.ForwardRefExoticComponent<any>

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

    requests: {
      baseUrl() {
        return `${modelType}/api/v1`
      },
      // 如果对接泰为hiagent接口，需要设置platform='hiAgent'
      platform: 'hiAgent',

      //问答接口
      send: {
        url: '/chat_query',
        stream: true,
        requestTransfer(params) {
          if (isPagesummary) {
            params.inputs = {
              HTML_CONTENT: htmlContent,
            }
          }
          return params
        },
        initOption: {
          requestTransfer(params) {
            if (isPagesummary) {
              params.Inputs.HTML_CONTENT = htmlContent
            }
            return params
          },
        },
      },
      //查询历史详情接口
      history: {
        url: '/get_conversation_messages',
        pageSize: 100,
      },
      //点赞点踩接口
      score: {
        url: '/feedback',
      },
      //停止生成接口
      stop: {
        url: '/stop_message',
      },

      // 历史会话列表
      historyConversation: {
        url: '/get_conversation_list',
      },
    },
  }

  const getPlaceholder = () => {
    return (
      Object.values(ModelType).find((item) => item.value === modelType)
        ?.placeholder || '请输入您的问题'
    )
  }

  useEffect(() => {
    setUUID(userInfo?.username)
  }, [])

  return (
    <Suspense fallback={<Loading />}>
      <LazyChatUi
        navbar={{
          showLogo: false,
          showCloseButton: false,
          title: '',
        }}
        ref={chatUiRef}
        config={config}
        historyConversation={{
          renderListItem(props) {
            return <HistoryListItem {...props} />
          },
        }}
        renderWelcome={(props) =>
          (<GuidePage {...props} />) as TRenderWelcomeReturnType
        }
        onReportLog={onReportLog}
        inputOptions={{
          minRows: 2,
        }}
        composerConfig={{
          aboveNode: <AboveNode chatUiRef={chatUiRef} />,
          placeholder: getPlaceholder(),
        }}
        renderFooterVersion={() => <FooterVersion />}
        showStopAnswer={true}
        showToken={false} // 不展示消耗的token数量
        showHallucination={false} // 不展示合规话术
      />
    </Suspense>
  )
}
