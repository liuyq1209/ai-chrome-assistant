import React from 'react'
import { Button } from 'antd/es'
import { MessageType } from '@src/common/const'
import { type GuidePageProps } from '@ht/chatui'
import { useToolType } from '@src/common/hooks'
import Navbar from './Navbar'
import { AddIcon, PageSummaryIcon, TranslateIcon } from '@src/common/Icons'
import Tools from './Tools'
import { chatLogo } from '@src/common/images'
import './style.less'

const GuidePage = React.forwardRef<HTMLDivElement, GuidePageProps>(
  (props, ref) => {
    const { navbar, chatUiRef } = props
    const { handleNewConversation, onSend } = chatUiRef.current || {}
    const { isTool } = useToolType()

    const chatButtons = [
      {
        name: '新建',
        icon: <AddIcon />,
        onClick: handleNewChat,
      },
      {
        name: '网页总结',
        icon: <PageSummaryIcon />,
        onClick: handlePageSummary,
      },
      {
        name: '网页翻译',
        icon: <TranslateIcon />,
        onClick: handleTranslate,
      },
    ]

    // 向当前标签页发送消息，启动翻译功能
    function handleTranslate() {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const currentTab = tabs[0]
        if (currentTab?.id) {
          chrome.tabs.sendMessage(currentTab.id, {
            type: MessageType.START_TRANSLATE,
          })
        }
      })
    }

    // 新建会话
    function handleNewChat() {
      handleNewConversation?.()
    }

    // 网页总结
    function handlePageSummary() {
      onSend?.('text', '网页总结', 'ss')
    }

    return (
      <div ref={ref} className="guide-page">
        <Navbar {...navbar} />
        {isTool ? (
          <Tools />
        ) : (
          <>
            <div className="chat-content">
              <div className="center-content">
                <img src={chatLogo} className="chat-logo" />
                <div className="first-title">Hi～我是HTSC AI</div>
                <div className="sub-title">
                  作为您的智能助手，可以为您答疑解惑
                </div>
              </div>
            </div>
            <div className="chat-footer">
              {chatButtons.map((chatButtonItem) => {
                const { icon, onClick, name } = chatButtonItem
                return (
                  <Button
                    key={name}
                    className="chat-button"
                    icon={icon}
                    onClick={onClick}
                  >
                    {name}
                  </Button>
                )
              })}
            </div>
          </>
        )}
      </div>
    )
  }
)

export default GuidePage
