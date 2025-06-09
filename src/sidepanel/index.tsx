/**
 * 侧边栏功能（Side Panel）是在 Chrome 114 版本后才添加的新功能
 */
import { Provider } from 'react-redux'
import { PersistGate } from '@plasmohq/redux-persist/integration/react'
import './style.less'
import { persistor, store } from '@src/store'
import AiChat from './components/AiChat'
import useExtensionUpdate from './hooks/useExtensionUpdate'

function IndexSidePanel() {
  const contextHolder = useExtensionUpdate()

  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <div className="side-panel">
          <AiChat />
          {contextHolder}
        </div>
      </PersistGate>
    </Provider>
  )
}

export default IndexSidePanel
