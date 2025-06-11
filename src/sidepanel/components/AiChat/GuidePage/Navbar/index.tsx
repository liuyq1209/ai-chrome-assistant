import { Tooltip, Segmented } from 'antd/es'
import { type NavbarProps } from '@ht/chatui'
import {
  handleTabType,
  type TtabType,
  TAB_TYPE_CONFIG,
} from '@src/store/aiChat'
import { useToolType } from '@src/common/hooks'
import { useAppDispatch } from '@src/store'
import { pcHistory } from '@src/common/images'
import './style.less'

export default (props: NavbarProps) => {
  const { onHistoryButtonClick } = props

  const dispatch = useAppDispatch()
  const { tabType } = useToolType()

  const handleHistoryButtonClick = () => {
    console.log('------------props------------')
    console.log(props)
    onHistoryButtonClick()
  }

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
        <img src={pcHistory} onClick={handleHistoryButtonClick} />
      </Tooltip>
    </div>
  )
}
