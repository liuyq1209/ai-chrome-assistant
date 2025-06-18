/**
 * 侧边栏功能（Side Panel）是在 Chrome 114 版本后才添加的新功能
 */
import { useEffect } from 'react'
import { Provider } from 'react-redux'
import { message } from 'antd/es'
import { PersistGate } from '@plasmohq/redux-persist/integration/react'
import { persistor, store } from '@src/store'
import { ModelType, MessageType } from '@src/common/const'
import { ipConnectivity } from '@src/common/utils'
import App from './App'
import './utils/log'
import './style.less'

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

  useEffect(() => {
    ipConnectivity(messageApi)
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

  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <App />
        {contextHolder}
      </PersistGate>
    </Provider>
  )
}
