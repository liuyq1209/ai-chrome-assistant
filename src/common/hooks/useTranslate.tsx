import { useEffect } from 'react'
import { message } from 'antd/es'
import { init } from '@ht/xlog'
import { ModelType, MessageType } from '@src/common/const'
import { ipConnectivity, isPrd } from '@src/common/utils'
import { store } from '@src/store'

export default () => {
  const [messageApi, contextHolder] = message.useMessage()

  const getUserId = () => {
    const userInfoState: any = store.getState()?.userInfo
    return userInfoState?.userInfo?.username
  }

  // 创建会话
  const createConversation = async (sendResponse) => {
    try {
      const response = await fetch(
        `${ModelType.translate.value}/api/v1/create_conversation`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            UserID: getUserId(),
          }),
        }
      )

      const res = await response.json()
      const conversationID = res?.Conversation?.AppConversationID

      if (conversationID) {
        sendResponse({
          code: '0',
          conversationID: conversationID,
        })
      } else {
        sendResponse({
          code: '1',
          error: '会话创建失败',
        })
      }
    } catch (error) {
      console.log('创建会话错误:', error)
      sendResponse({
        code: '1',
        error: error.message,
      })
    }
  }

  // 处理翻译请求
  const handleTranslate = async (query, conversationID, sendResponse) => {
    try {
      const chatResponse = await fetch(
        `${ModelType.translate.value}/api/v1/chat_query`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            UserID: getUserId(),
            query: query,
            AppConversationID: conversationID,
            ResponseMode: 'blocking',
          }),
        }
      )

      const chatRes = await chatResponse.text()
      console.log('翻译响应:', chatRes)

      const regex = /翻译结果：(.*?)(?=")/
      const match = chatRes.match(regex)

      if (match) {
        const translation = match[1].trim()
        sendResponse({
          code: '0',
          result: translation,
        })
      } else {
        sendResponse({
          code: '1',
          error: '翻译结果解析失败',
        })
      }
    } catch (error) {
      console.log('翻译错误:', error)
      sendResponse({
        code: '1',
        error: error.message,
      })
    }
  }

  // 初始化日志
  const initLog = () => {
    init({
      from: 'HtscAiExtension',
      types: ['fetch', 'unhandledrejection', 'windowError'],
      myTrackConfig: {
        // 项目信息配置，数据是上报到数智中台，需要去数智中台申请一个项目（product_id和product_name）
        product_id: '366',
        product_name: 'Web开发平台',
        channel_env: isPrd ? 'prd_outer' : 'prd_outer_test', // 上报环境
      },
    })
  }

  useEffect(() => {
    ipConnectivity(messageApi)
    initLog()
    const messageHandler = (message, sender, sendResponse) => {
      if (message.type === MessageType.CREATE_CONVERSATION) {
        createConversation(sendResponse)
      } else if (message.type === MessageType.BATCH_TRANSLATE) {
        const { query, conversationID } = message.data
        handleTranslate(query, conversationID, sendResponse)
      } else if (message.type === MessageType.SINGLE_TRANSLATE) {
        const { query, conversationID } = message.data
        handleTranslate(query, conversationID, sendResponse)
      }
      return true
    }

    chrome.runtime.onMessage.addListener(messageHandler)

    // 清理函数
    return () => {
      chrome.runtime.onMessage.removeListener(messageHandler)
    }
  }, [])

  return contextHolder
}
