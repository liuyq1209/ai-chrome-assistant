import { useUserInfo } from '@src/common/hooks'
import AiChat from './components/AiChat'
import Login from './components/Login'
import './style.less'

export default () => {
  const { userInfo } = useUserInfo()

  console.log('----------------userInfo------------------')
  console.log(userInfo)

  return (
    <div className="side-panel">
      {userInfo?.username ? <AiChat /> : <Login />}
    </div>
  )
}
