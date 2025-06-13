import { Tooltip, Segmented } from 'antd/es'
import { type NavbarProps } from '@ht/chatui'
import { log } from '@ht/xlog'
import { useToolType } from '@src/common/hooks'
import {
  useAppDispatch,
  handleTabType,
  TAB_TYPE_CONFIG,
  type TtabType,
} from '@src/store'
import { pcHistory } from '@src/common/images'
import './style.less'

export default (props: NavbarProps) => {
  const { onHistoryButtonClick } = props
  const dispatch = useAppDispatch()
  const { tabType } = useToolType()

  const reportLog = (pageTitle) => {
    log({
      id: 'button_click',
      page_id: 'navbar',
      page_title: pageTitle,
    })
  }

  const handleHistoryButtonClick = () => {
    reportLog('查看历史会话')
    onHistoryButtonClick()
  }

  const handleSegmentChange = (value: TtabType) => {
    reportLog(value)
    dispatch(handleTabType(value))
  }

  return (
    <div className="htsc-chatui-navbar">
      <Segmented
        options={Object.keys(TAB_TYPE_CONFIG).map((key) => {
          const { value, Icon } = TAB_TYPE_CONFIG[key]
          return { label: value, value, icon: <Icon /> }
        })}
        value={tabType}
        onChange={handleSegmentChange}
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
