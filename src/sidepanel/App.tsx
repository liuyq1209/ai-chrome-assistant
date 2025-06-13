import { useUserInfo } from '@src/common/hooks'
import AiChat from './components/AiChat'
import Login from './components/Login'
import './style.less'

export default () => {
  const { userInfo } = useUserInfo()
  
  // 创建会话
  const createConversation = async (sendResponse) => {
    try {
      const response = await fetch(
        'http://agent-proxy.sit.saas.htsc/translate/api/v1/create_conversation',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            UserID: userInfo?.username,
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
      console.log('query',query);
      
      const chatResponse = await fetch(
        'http://agent-proxy.sit.saas.htsc/translate/api/v1/chat_query',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            UserID: userInfo?.username,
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

  // 在sidepanel中
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'CREATE_CONVERSATION') {
      createConversation(sendResponse)
    } else if (message.type === 'BATCH_TRANSLATE') {
      const { query, conversationID } = message.data
      handleTranslate(query, conversationID, sendResponse)
    } else if (message.type === 'SINGLE_TRANSLATE') {
      const { query, conversationID } = message.data
      handleTranslate(query, conversationID, sendResponse)
    }
    return true // 如果需要异步响应
  })

  return (
    <div className="side-panel">
      {userInfo?.username ? <AiChat /> : <Login />}
    </div>
  )
}
