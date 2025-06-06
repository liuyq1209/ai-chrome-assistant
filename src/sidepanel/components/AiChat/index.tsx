import React, { useState } from 'react'
import Tooltip from 'antd/es/tooltip'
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
    title: 'Hi～我是HTSC AI',
    subtitle: '作为您的智能助手，可以为您答疑解惑',
  }

  const renderNavbar = () => {
    return (
      <div className="htsc-chatui-navbar">
        <div></div>
        <Tooltip title="查看历史会话" placement="bottomRight" />
      </div>
    )
  }

  const placeholder = '欢迎来到HTSC AI，您可以问我任何问题'
  return (
    <ChatUi
      historyConversation={historyConversation}
      navbar={navbar}
      welcome={welcome}
      placeholder={placeholder}
      renderNavbar={renderNavbar}
    />
  )
}
