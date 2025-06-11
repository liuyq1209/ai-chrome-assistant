import React from 'react'
import { Button } from 'antd/es'
import { MessageType } from '@src/common/const'
import { AddIcon, PageSummaryIcon, TranslateIcon } from '@src/common/Icons'
import './style.less'

export default React.forwardRef((props: any, ref) => {
  const { chatUiRef } = props
  const { handleNewConversation, onSend } =
    chatUiRef?.current?.chatContext || {}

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
    <div className="chat-above-node">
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
  )
})
