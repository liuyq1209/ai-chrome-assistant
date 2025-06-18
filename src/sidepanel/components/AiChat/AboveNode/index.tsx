import React, { useEffect } from 'react'
import { Button, message } from 'antd/es'
import { log } from '@ht/xlog'
import {
  useAppDispatch,
  handleModelType,
  handleHtmlContent,
  handleForcePageSummary,
} from '@src/store'
import { useAiChat } from '@src/common/hooks'
import { MessageType, ModelType } from '@src/common/const'
import { isExtensionPage } from '@src/common/utils'
import { AddIcon, PageSummaryIcon, TranslateIcon } from '@src/common/Icons'
import './style.less'

export default React.forwardRef((props: any, ref) => {
  const { chatUiRef } = props
  const dispatch = useAppDispatch()
  const [messageApi, contextHolder] = message.useMessage()
  const { isPagesummary, modelTypeLabel, forcePageSummary } = useAiChat()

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

  const handleCurrentTab = (cb) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const currentTab = tabs[0]
      if (isExtensionPage(currentTab.url)) {
        messageApi.open({
          type: 'error',
          content: '不支持浏览器扩展页面，请在其他页面尝试',
        })
        return
      }
      if (currentTab?.id) {
        cb(currentTab)
      }
    })
  }

  // 向当前标签页发送消息，启动翻译功能
  function handleTranslate(pageTitle) {
    const { handleNewConversation } = chatUiRef?.current?.chatContext || {}

    handleCurrentTab((currentTab) => {
      reportLog(pageTitle)
      dispatch(handleModelType(ModelType.translate.value))
      handleNewConversation?.()
      chrome.tabs.sendMessage(currentTab.id, {
        type: MessageType.START_TRANSLATE,
      })
    })
  }

  // 新建会话
  function handleNewChat(pageTitle) {
    const { handleNewConversation } = chatUiRef?.current?.chatContext || {}
    reportLog(pageTitle)
    dispatch(handleModelType(ModelType.general.value))
    handleNewConversation?.()
  }

  async function extractPageContent(currentTab: any): Promise<string> {
    return new Promise((resolve) => {
      chrome.scripting
        .executeScript({
          target: { tabId: currentTab.id },
          func: () => {
            // 非递归、深度优先遍历获取所有的dom元素
            const DFSDomTraversal = (root) => {
              if (!root) return

              const arr = []
              const queue = [root]
              let node = queue.shift()

              while (node) {
                arr.push(node)
                const childLen = node.children.length
                if (childLen) {
                  for (let i = childLen - 1; i >= 0; i--) {
                    queue.unshift(node.children[i])
                  }
                }
                node = queue.shift()
              }
              return arr
            }

            /**
             * 获取dom结构
             */
            function copyRootDomContent(root, copyRoot) {
              const rootDom = DFSDomTraversal(root)
              const copyRootDom = DFSDomTraversal(copyRoot)
              const removeElement = (originElement, eleIndex) => {
                const copyElement = copyRootDom[eleIndex]

                // 要过滤的标签列表
                const FILTER_TAGS = [
                  'canvas',
                  'svg',
                  'img',
                  'video',
                  'audio',
                  'iframe',
                  'embed',
                  'meta',
                  'link',
                  'script',
                  'style',
                  'hr',
                ]

                // 检查元素是否隐藏
                function isHidden(node) {
                  if (!(node instanceof Element)) return false

                  const style = window.getComputedStyle(node)
                  return (
                    style.display === 'none' ||
                    style.visibility === 'hidden' ||
                    style.opacity === '0' ||
                    node.hasAttribute('hidden')
                  )
                }

                if (
                  FILTER_TAGS.includes(originElement.tagName?.toLowerCase())
                ) {
                  copyElement.remove()
                } else if (isHidden(originElement)) {
                  copyElement.remove()
                }
              }

              rootDom.forEach(removeElement)
              return new XMLSerializer().serializeToString(copyRoot)
            }

            const copyHtmlContent = () => {
              const root = document.documentElement
              const cloneRoot = root.cloneNode(true)
              const content = copyRootDomContent(root, cloneRoot)

              return content.replace(/\s+/g, ' ')
            }
            return copyHtmlContent()
          },
        })
        .then((result) => {
          resolve(result[0].result)
        })
    })
  }

  // 网页总结
  async function handlePageSummary(pageTitle) {
    handleCurrentTab(async (currentTab) => {
      const content = await extractPageContent(currentTab)
      reportLog(pageTitle)
      dispatch(handleModelType(ModelType.pagesummary.value))
      dispatch(handleHtmlContent(content))
      dispatch(handleForcePageSummary())
    })
  }

  useEffect(() => {
    const { handleNewConversation, onSend } =
      chatUiRef?.current?.chatContext || {}
    if (isPagesummary) {
      handleNewConversation?.()
      onSend?.('text', '请帮我生成简短摘要', {}) // 自动去回答
    }
  }, [forcePageSummary])
  return (
    <div className="chat-above-node">
      {contextHolder}
      {chatButtons.map((chatButtonItem) => {
        const { icon, onClick, name } = chatButtonItem
        return (
          <Button
            key={name}
            className={`chat-button ${name === modelTypeLabel ? 'active' : ''}`}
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
