/**
 * 通过chrome-extension://<extension-id>/tabs/upgrade.html 访问
 */
import { VersionIcon, DateIcon, ZipIcon } from '@src/common/Icons'
import './style.less'

export default () => {
  const versionList = [
    {
      version: '1.0.0',
      date: '2023-01-01',
      changeList: ['新增功能1', '新增功能2', '新增功能3', '修复bug1'],
    },
    {
      version: '1.0.1',
      date: '2023-01-01',
      changeList: ['新增功能1'],
    },
  ]
  return (
    <div className="upgrade-page">
      <div className="title">HTSC AI插件版本列表</div>
      <div className="version-list-wrap">
        <div className="header">
          <div className="version">
            <VersionIcon />
            <span className="version-name">Versions</span>
          </div>
        </div>
        {versionList.map((versionItem) => {
          const { version, date, changeList } = versionItem

          return (
            <div className="version-list-item" key={version}>
              <div className="version-num">{version}</div>
              <ul className="change-wrap">
                {(changeList || []).map((changeItem) => {
                  return (
                    <li className="change-item" key={changeItem}>
                      {changeItem}
                    </li>
                  )
                })}
              </ul>
              <div className="date-wrap">
                <div className="date-box">
                  <DateIcon />
                  <span className="date">{date}</span>
                </div>
                <div className="zip-box">
                  <ZipIcon />
                  <span className="zip">zip</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
