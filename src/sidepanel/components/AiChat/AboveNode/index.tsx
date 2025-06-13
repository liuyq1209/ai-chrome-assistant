import React from 'react'
import { Button } from 'antd/es'
import { log } from '@ht/xlog'
import { useAppDispatch, handleMessageType } from '@src/store'
import { MessageType } from '@src/common/const'
import { AddIcon, PageSummaryIcon, TranslateIcon } from '@src/common/Icons'
import './style.less'

export default React.forwardRef((props: any, ref) => {
  const { chatUiRef } = props
  const dispatch = useAppDispatch()
  const { handleNewConversation, onSend } =
    chatUiRef?.current?.chatContext || {}

  const quickReplyBtnObj = {
    newChatTitle: '新建',
    pageSummaryTitle: '网页总结',
    translateTitle: '网页翻译',
  }
  const { newChatTitle, pageSummaryTitle, translateTitle } = quickReplyBtnObj

  const chatButtons = [
    {
      name: newChatTitle,
      icon: <AddIcon />,
      onClick: () => handleNewChat(newChatTitle),
    },
    {
      name: pageSummaryTitle,
      icon: <PageSummaryIcon />,
      onClick: () => handlePageSummary(pageSummaryTitle),
    },
    {
      name: translateTitle,
      icon: <TranslateIcon />,
      onClick: () => handleTranslate(translateTitle),
    },
  ]

  const reportLog = (pageTitle) => {
    log({
      id: 'button_click',
      page_id: 'quickReplyBtn',
      page_title: pageTitle,
    })
  }

  // 向当前标签页发送消息，启动翻译功能
  function handleTranslate(pageTitle) {
    reportLog(pageTitle)
    dispatch(handleMessageType(MessageType.START_TRANSLATE.value))
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const currentTab = tabs[0]
      if (currentTab?.id) {
        chrome.tabs.sendMessage(currentTab.id, {
          type: MessageType.START_TRANSLATE.value,
        })
      }
    })
  }

  // 新建会话
  function handleNewChat(pageTitle) {
    reportLog(pageTitle)
    handleNewConversation?.()
  }

  // 网页总结
  function handlePageSummary(pageTitle) {
    reportLog(pageTitle)
    dispatch(handleMessageType(MessageType.SUMMARY_PAGE.value))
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
