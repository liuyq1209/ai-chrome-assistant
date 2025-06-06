import React from 'react'
import Button from 'antd/es/button'
import Navbar from './Navbar'
import { AddIcon, PageIcon, TranslateIcon } from './Icon'
import chatLogo from './images/chatLogo.png'
import './style.less'

const GuidePage = React.forwardRef<HTMLDivElement>((props, ref) => {
  return (
    <div ref={ref} className="guide-page">
      <Navbar />
      <div className="chat-content">
        <div className="center-content">
          <img src={chatLogo} className="chat-logo" />
          <div className="first-title">Hi～我是HTSC AI</div>
          <div className="sub-title">作为您的智能助手，可以为您答疑解惑</div>
        </div>
      </div>
      <div className="chat-footer">
        <Button className="chat-button" icon={<AddIcon />}>
          新建
        </Button>
        <Button className="chat-button" icon={<PageIcon />}>
          网页总结
        </Button>
        <Button className="chat-button" icon={<TranslateIcon />}>
          网页翻译
        </Button>
      </div>
    </div>
  )
})

export default GuidePage
