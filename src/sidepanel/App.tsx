import { useUserInfo, useTranslate } from '@src/common/hooks'
import AiChat from './components/AiChat'
import Login from './components/Login'
import './style.less'

export default () => {
  const contextHolder = useTranslate()
  const { userInfo } = useUserInfo()

  return (
    <div className="side-panel">
      {userInfo?.username ? <AiChat /> : <Login />}
      {contextHolder}
    </div>
  )
}
