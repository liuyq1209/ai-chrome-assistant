import React, { useRef } from 'react'
import ChatUi from '@ht/chatui'
import { useToolType } from '@src/hooks'
import GuidePage from './GuidePage'
import FooterVersion from './FooterVersion'
import { ChatUiConfig } from './config'
import '@ht/chatui/dist/index.css'
import './style.less'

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
    <ChatUi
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
  )
}
