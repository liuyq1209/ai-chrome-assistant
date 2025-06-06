/**
 * 侧边栏功能（Side Panel）是在 Chrome 114 版本后才添加的新功能
 */

import { useState } from 'react'
import { Provider } from 'react-redux'
import { PersistGate } from '@plasmohq/redux-persist/integration/react'
import { persistor, store } from '@src/store'
import { START_TRANSLATE } from '@src/const'
import AiChat from './components/AiChat'
import './style.less'

function IndexSidePanel() {
  const [data, setData] = useState('')

  const handleTranslate = () => {
    // 向当前标签页发送消息
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const currentTab = tabs[0]
      if (currentTab?.id) {
        chrome.tabs.sendMessage(currentTab.id, { type: START_TRANSLATE })
      }
    })
  }

  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <div className="side-panel">
          {/* <Button type="primary" onClick={handleTranslate}>
        开始翻译
      </Button> */}
          <AiChat />
        </div>
      </PersistGate>
    </Provider>
  )
}

export default IndexSidePanel
