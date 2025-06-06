import React, { useState } from 'react'
import ChatUi from '@ht/chatui'
import '@ht/chatui/dist/index.css'
import './style.less'

export default function AiChat() {
  const [historyConversation, setHistoryConversation] = useState({})
  // 头部导航栏配置
  const navbar = {
    showCloseButton: false, // 是否显示关闭按钮
  }
  // 欢迎页配置
  const welcome = {
    keyboardShow: false,
  }

  const placeholder = '欢迎来到HTSC AI，您可以问我任何问题'
  return (
    <ChatUi
      historyConversation={historyConversation}
      navbar={navbar}
      welcome={welcome}
      placeholder={placeholder}
    />
  )
}
