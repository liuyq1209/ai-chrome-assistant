import './style.less'

export default (props) => {
  const { question, conversationId, activeConversationId, createTime } = props

  return (
    <div
      className={`history-list-item ${conversationId === activeConversationId ? 'active' : ''}`}
    >
      <div className="question">{question}</div>
      <div className="time">{createTime?.substring(5)}</div>
    </div>
  )
}
