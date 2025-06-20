import React, { useEffect, useRef } from 'react'
import { Button, message } from 'antd/es'
import { log } from '@ht/xlog'
import { useAppDispatch, handleModelType, handleHtmlContent } from '@src/store'
import { useAiChat } from '@src/common/hooks'
import { MessageType, ModelType } from '@src/common/const'
import { isExtensionPage } from '@src/common/utils'
import { MessageIcon, PageSummaryIcon, TranslateIcon } from '@src/common/Icons'
import './style.less'

export default React.forwardRef((props: any, ref) => {
  const { chatUiRef } = props
  const dispatch = useAppDispatch()
  const [messageApi, contextHolder] = message.useMessage()
  const { modelType, modelTypeLabel, isPagesummary } = useAiChat()
  const didMountRef = useRef(false)
  const { general, pagesummary, translate } = ModelType

  const chatButtons = [
    {
      name: general.label,
      icon: <MessageIcon />,
      onClick: () => handleNewChat(general.label),
    },
    {
      name: pagesummary.label,
      icon: <PageSummaryIcon />,
      onClick: () => handlePageSummary(pagesummary.label),
    },
    {
      name: translate.label,
      icon: <TranslateIcon />,
      onClick: () => handleTranslate(translate.label),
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
          content: '不支持Chrome内置页面，请在其他页面尝试',
        })
        return
      }
      if (currentTab?.id) {
        cb(currentTab)
      }
    })
  }

  // 检查content script是否已注入
  const checkContentScriptInjected = async (
    tabId: number
  ): Promise<boolean> => {
    try {
      return await new Promise((resolve) => {
        chrome.tabs.sendMessage(
          tabId,
          { type: MessageType.CHECK_CONTENT_SCRIPT },
          (response) => {
            if (chrome.runtime.lastError) {
              resolve(false)
            } else {
              resolve(true)
            }
          }
        )
      })
    } catch (error) {
      console.error('检查content script注入失败:', error)
      return false
    }
  }

  // 刷新当前页面
  const refreshCurrentPage = async (tabId: number) => {
    try {
      await chrome.tabs.reload(tabId)
    } catch (error) {}
  }

  // 向当前标签页发送消息，启动翻译功能
  function handleTranslate(pageTitle) {
    const { handleNewConversation } = chatUiRef?.current?.chatContext || {}

    const handleStartTranslate = (currentTab) => {
      reportLog(pageTitle)
      dispatch(handleModelType(ModelType.translate.value))
      handleNewConversation?.()
      chrome.tabs.sendMessage(currentTab.id, {
        type: MessageType.START_TRANSLATE,
      })
    }

    handleCurrentTab(async (currentTab) => {
      const isInjected = await checkContentScriptInjected(currentTab.id)
      if (!isInjected) {
        // 如果未注入，刷新页面
        await refreshCurrentPage(currentTab.id)
        // 监听页面加载完成事件
        chrome.tabs.onUpdated.addListener(
          async function listener(tabId, changeInfo) {
            if (tabId === currentTab.id && changeInfo.status === 'complete') {
              // 页面加载完成后，移除监听器
              chrome.tabs.onUpdated.removeListener(listener)

              // 确保content script注入完成
              const isInjectedAfterReload = await checkContentScriptInjected(
                currentTab.id
              )
              if (isInjectedAfterReload) {
                // content script已注入，继续执行翻译
                handleStartTranslate(currentTab)
              } else {
                messageApi.error('翻译功能注入失败，请手动刷新页面后重试')
              }
            }
          }
        )
        return
      }
      handleStartTranslate(currentTab)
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
              console.log('--------------copyHtmlContent-------------------')
              console.log(document.title)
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

  // 网页问答
  async function handlePageSummary(pageTitle) {
    if (isPagesummary) {
      messageApi.info('请直接输入您的问题')
      return
    }
    handleCurrentTab(async (currentTab) => {
      const content = await extractPageContent(currentTab)
      reportLog(pageTitle)
      dispatch(handleModelType(ModelType.pagesummary.value))
      dispatch(handleHtmlContent(content))
    })
  }

  const handleGenerateSummary = () => {
    const { handleNewConversation, onSend } =
      chatUiRef?.current?.chatContext || {}
    handleCurrentTab(() => {
      handleNewConversation?.()
      // const question = `当前页面标题：${currentTab.title}\n\n当前页面URL：${currentTab.url}\n\n正在生成简短摘要`
      // onSend?.('text', question, {}) // 自动去回答
    })
  }

  const handleSetHtmlContent = async (tab) => {
    const content = await extractPageContent(tab)
    dispatch(handleHtmlContent(content))
  }
  useEffect(() => {
    // 初次渲染收集页面内容
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const currentTab = tabs[0]
      if (currentTab?.id) {
        handleSetHtmlContent(currentTab)
      }
    })

    // 监听tab切换，自动提取页面内容
    const handleTabActivated = (activeInfo) => {
      // 切换现有tab
      chrome.tabs.get(activeInfo.tabId, async (tab) => {
        console.log('--------get-----tab-1---------------------')
        console.log(tab)
        if (tab.status !== 'complete') {
          return
        }
        handleSetHtmlContent(tab)
      })
      // 新开tab
      const onUpdatedListener = (tabId, changeInfo, tab) => {
        console.log('----------onUpdatedListener-2--------------')
        console.log(tabId)
        console.log(changeInfo)
        if (tabId === activeInfo.tabId && changeInfo.status === 'complete') {
          chrome.tabs.onUpdated.removeListener(onUpdatedListener)
          handleSetHtmlContent(tab)
        }
      }
      chrome.tabs.onUpdated.addListener(onUpdatedListener)
    }

    chrome.tabs.onActivated.addListener(handleTabActivated)
    return () => {
      chrome.tabs.onActivated.removeListener(handleTabActivated)
    }
  }, [])

  useEffect(() => {
    if (!isPagesummary) {
      return
    }
    // 网页总结模型
    if (didMountRef.current) {
      handleGenerateSummary() // 只在modelType被设置为pagesummary时触发
    } else {
      didMountRef.current = true // 首次渲染时不触发
    }
  }, [modelType])
  return (
    <div className="chat-above-node">
      {contextHolder}
      {chatButtons.map((chatButtonItem) => {
        const { icon, onClick, name } = chatButtonItem
        return (
          <Button
            key={name}
            className={`chat-button ${name === modelTypeLabel ? 'active' : ''} ${name === general.label ? 'general' : ''}`}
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
