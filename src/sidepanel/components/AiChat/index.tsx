import React, { useState } from 'react'
import ChatUi from '@ht/chatui'
import Navbar from './Navbar'
import { navbar, welcome, placeholder } from './const'
import '@ht/chatui/dist/index.css'
import './style.less'

function AiChat() {
  const [historyConversation, setHistoryConversation] = useState({})

  return (
    <ChatUi
      historyConversation={historyConversation}
      navbar={navbar}
      welcome={welcome}
      placeholder={placeholder}
      renderNavbar={() => <Navbar />}
    />
  )
}

export default AiChat
