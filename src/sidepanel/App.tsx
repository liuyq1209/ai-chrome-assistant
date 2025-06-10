import { useUserInfo, useExtensionUpdate } from '@src/hooks'
import AiChat from './components/AiChat'
import Login from './components/Login'
import './style.less'

export default () => {
  const contextHolder = useExtensionUpdate()
  const { userInfo } = useUserInfo()

  console.log('----------------userInfo------------------')
  console.log(userInfo)

  return (
    <div className="side-panel">
      {userInfo?.username ? <AiChat /> : <Login />}
      {contextHolder}
    </div>
  )
}
