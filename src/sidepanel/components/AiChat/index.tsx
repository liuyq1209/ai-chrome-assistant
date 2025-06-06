import React from 'react'
import ChatUi from '@ht/chatui'
import { useToolType } from '@src/hooks'
import GuidePage from './GuidePage'
import '@ht/chatui/dist/index.css'
import './style.less'

export default () => {
  const { isTool } = useToolType()

  type TRenderWelcomeReturnType = React.ReactNode &
    React.ForwardRefExoticComponent<any>

  return (
    <ChatUi
      historyConversation={{}}
      renderWelcome={(props) =>
        (<GuidePage {...props} />) as TRenderWelcomeReturnType
      }
      renderComposer={isTool ? () => <></> : null}
    />
  )
}
