import React from 'react'
import Button from 'antd/es/button'
import { START_TRANSLATE } from '@src/const'
import { type GuidePageProps } from '@ht/chatui'
import { useToolType } from '@src/hooks'
import Navbar from './Navbar'
import { AddIcon, PageIcon, TranslateIcon } from './Icon'
import Tools from './Tools'
import chatLogo from './images/chatLogo.png'
import './style.less'

const GuidePage = React.forwardRef<HTMLDivElement, GuidePageProps>(
  (props, ref) => {
    const { navbar } = props

    const { isTool } = useToolType()
    console.log('----------navbar-----------------')
    console.log(navbar)

    // 向当前标签页发送消息，启动翻译功能
    const handleTranslate = () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const currentTab = tabs[0]
        if (currentTab?.id) {
          chrome.tabs.sendMessage(currentTab.id, { type: START_TRANSLATE })
        }
      })
    }
    return (
      <div ref={ref} className="guide-page">
        <Navbar {...navbar} />
        {isTool ? (
          <Tools />
        ) : (
          <>
            <div className="chat-content">
              <div className="center-content">
                <img src={chatLogo} className="chat-logo" />
                <div className="first-title">Hi～我是HTSC AI</div>
                <div className="sub-title">
                  作为您的智能助手，可以为您答疑解惑
                </div>
              </div>
            </div>
            <div className="chat-footer">
              <Button className="chat-button" icon={<AddIcon />}>
                新建
              </Button>
              <Button className="chat-button" icon={<PageIcon />}>
                网页总结
              </Button>
              <Button
                className="chat-button"
                icon={<TranslateIcon />}
                onClick={handleTranslate}
              >
                网页翻译
              </Button>
            </div>
          </>
        )}
      </div>
    )
  }
)

export default GuidePage
