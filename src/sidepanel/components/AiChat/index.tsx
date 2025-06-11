import React, { useRef, lazy, Suspense } from 'react'
import { Spin } from 'antd/es'
import { useToolType, useUserInfo } from '@src/common/hooks'
import GuidePage from './GuidePage'
import FooterVersion from './FooterVersion'
import { getChatUiConfig } from './config'
import '@ht/chatui/dist/index.css'
import './style.less'

const LazyChatUi = lazy(() => import('@ht/chatui'))

export default () => {
  const { userInfo } = useUserInfo()
  const { isTool } = useToolType()
  const chatUiRef = useRef(null)

  type TRenderWelcomeReturnType = React.ReactNode &
    React.ForwardRefExoticComponent<any>

  const onReportLog = (params) => {
    console.log('----------params----------------')
    console.log(params)
  }

  return (
    <Suspense
      fallback={
        <Spin
          tip="Loading"
          size="large"
          style={{ width: '100%', marginTop: '40vh' }}
        ></Spin>
      }
    >
      <LazyChatUi
        ref={chatUiRef}
        config={getChatUiConfig(userInfo?.username)}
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
