import React, { useState } from 'react'
import ChatUi from '@ht/chatui'
import GuidePage from './GuidePage'
import '@ht/chatui/dist/index.css'
import './style.less'

export default () => {
  const [historyConversation, setHistoryConversation] = useState({})

  return (
    <ChatUi
      historyConversation={historyConversation}
      renderWelcome={(props) =>
        (<GuidePage {...props} />) as React.ReactNode &
          React.ForwardRefExoticComponent<any>
      }
    />
  )
}
