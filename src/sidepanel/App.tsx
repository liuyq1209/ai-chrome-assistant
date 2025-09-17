import Routing from './routes'
import './style.less'
import { useVersion } from '@/src/common/utils/version'
import UpdateVersion from '@src/sidepanel/components/UpdateVersion'

export default () => {
  const { isLatestVersion, latestVersion } = useVersion()

  if (!isLatestVersion) {
    return <UpdateVersion latestVersion={latestVersion} />
  }
  return (
    <div className="side-panel">
      <Routing />
    </div>
  )
}
