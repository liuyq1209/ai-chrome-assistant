import { useUserInfo } from '@src/common/hooks'
import AiChat from './components/AiChat'
import Login from './components/Login'
import './style.less'

export default () => {
  const { userInfo } = useUserInfo()
  const handleTranslate = async (textContent, sendResponse) => {
    try {
      console.log('-------------handleTranslateTextContent-1-----------------')
      console.log(userInfo)
      // 调用翻译API（这里使用示例API，你需要替换为实际的翻译API）
      const response = await fetch(
        'http://10.102.92.224:6789/api/v1/create_conversation',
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
      // console.log('-------------response-----------------')
      // console.log(res)
      const conversationID = res?.Conversation?.AppConversationID
      // console.log('-------------response-2----------------')
      // console.log(conversationID)

      const chatResponse = await fetch(
        'http://10.102.92.224:6789/api/v1/chat_query',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            UserID: userInfo?.username,
            query: textContent,
            AppConversationID: conversationID,
            ResponseMode: 'blocking',
          }),
        }
      )
      const chatRes = await chatResponse.text()
      console.log('-------------chatRes-----------------')
      console.log(chatRes)
      const regex = /翻译结果：(.*?)(?=")/
      const match = chatRes.match(regex)
      console.log('-------------match-----------------')
      console.log(match)
      if (match) {
        const translation = match[1].trim() // "Drum Tower 21°C，"
        sendResponse({
          code: '0',
          result: translation,
        })
      }
    } catch (error) {
      console.log('--------------------error--------------------')
      console.log(error)
    }
  }

  // 在sidepanel中
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'YOUR_MESSAGE_TYPE') {
      // 处理消息
      handleTranslate(message.data, sendResponse)
    }
    return true // 如果需要异步响应
  })

  return (
    <div className="side-panel">
      {userInfo?.username ? <AiChat /> : <Login />}
    </div>
  )
}
