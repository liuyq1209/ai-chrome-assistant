import { useEffect } from 'react'
import { notification, Space, Button } from 'antd'
import { MessageType, type ILatestVersionInfo } from '@src/const'
import { SmileOutlined } from '@ant-design/icons'

export default () => {
  const [api, contextHolder] = notification.useNotification()

  const openNotification = (versionInfo: ILatestVersionInfo) => {
    const { title, description, downloadUrl } = versionInfo

    // 关闭轮训检查
    const handleCloseUpdateNotification = () => {
      chrome.runtime.sendMessage({
        type: MessageType.STOP_UPDATE_NOTIFICATION,
      })
    }

    // 下载插件
    const handleDownloadExtension = () => {
      chrome.downloads.download({
        url: downloadUrl,
        saveAs: true,
      })
    }

    const handleConfirm = () => {
      handleDownloadExtension()
      handleCloseUpdateNotification()
      api.destroy()
    }

    const btn = (
      <Space>
        <Button size="small" onClick={handleConfirm}>
          确定
        </Button>
      </Space>
    )
    api.open({
      message: title,
      description,
      btn,
      closeIcon: null,
      icon: <SmileOutlined style={{ color: '#108ee9' }} />,
    })
  }

  const handleUpdateNotification = () => {
    chrome.runtime.onMessage.addListener((message) => {
      if (message.type === MessageType.EXTENSION_UPDATE) {
        console.log('收到更新通知:', message)
        openNotification(message.data)
      }
    })
  }

  useEffect(() => {
    handleUpdateNotification()
  }, [])

  return contextHolder
}
