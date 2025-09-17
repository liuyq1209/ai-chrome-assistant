/**
 * 侧边栏功能（Side Panel）是在 Chrome 114 版本后才添加的新功能
 */
import { MemoryRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { PersistGate } from '@plasmohq/redux-persist/integration/react'
import { persistor, store } from '@src/store'
import Login from '@src/sidepanel/components/Login'
import Loading from '@src/sidepanel/components/Loading'
import App from './App'
import './style.less'
import { useAuth } from '@/src/common/hooks/useAuth'
import { useVersion } from '@/src/common/utils/version'
import UpdateVersion from '@src/sidepanel/components/UpdateVersion'

export default () => {
  const { isCompleted, isLoading } = useAuth()
  const { isLatestVersion, latestVersion } = useVersion()

  if (!isLatestVersion) {
    return <UpdateVersion latestVersion={latestVersion} />
  }

  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <MemoryRouter>
          {isLoading ? (
            <Loading />
          ) : !isCompleted ? (
            <Login />
          ) : (
            <App />
          )}
        </MemoryRouter>
      </PersistGate>
    </Provider>
  )
}
