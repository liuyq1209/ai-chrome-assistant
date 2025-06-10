import React, { useRef, lazy, Suspense } from 'react'
import { Spin } from 'antd/es'
import { useToolType } from '@src/hooks'
import GuidePage from './GuidePage'
import FooterVersion from './FooterVersion'
import { ChatUiConfig } from './config'
import '@ht/chatui/dist/index.css'
import './style.less'

const LazyChatUi = lazy(() => import('@ht/chatui'))

export default () => {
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
        config={ChatUiConfig}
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
