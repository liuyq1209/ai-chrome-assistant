import { useTranslate } from '@src/common/hooks'
import Routing from './routes'
import './style.less'

export default () => {
  const contextHolder = useTranslate()

  return (
    <div className="side-panel">
      <Routing />
      {contextHolder}
    </div>
  )
}
