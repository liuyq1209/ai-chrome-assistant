import Tooltip from 'antd/es/tooltip'
import Segmented from 'antd/es/segmented'
import {
  handleTabType,
  type TtabType,
  TAB_TYPE_CONFIG,
} from '@src/store/aiChat'
import { useAppDispatch, useAppSelector } from '@src/store'
import pcHistory from '@src/sidepanel/images/pcHistory.png'
import './style.less'

function Navbar() {
  const dispatch = useAppDispatch()
  const tabType = useAppSelector((state) => state.aiChat.tabType)

  return (
    <div className="htsc-chatui-navbar">
      <Segmented
        options={Object.keys(TAB_TYPE_CONFIG).map((key) => {
          const { value, Icon } = TAB_TYPE_CONFIG[key]
          return { label: value, value, icon: <Icon /> }
        })}
        value={tabType}
        onChange={(value) => dispatch(handleTabType(value as TtabType))}
      />
      <Tooltip
        title="查看历史会话"
        placement="bottomRight"
        className="history-icon"
      >
        <img src={pcHistory} alt="" />
      </Tooltip>
    </div>
  )
}

export default Navbar
