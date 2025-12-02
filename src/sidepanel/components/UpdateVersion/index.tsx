import React from 'react'
import { update } from '@src/common/images'
import { getBaseUrl } from '@src/common/utils/baseUrl'
import './style.less'

interface UpdateVersionProps {
  latestVersion: string | null
  updateType: number | null // 0: 强制更新, 1: 非强制更新
}

const UpdateVersion: React.FC<UpdateVersionProps> = ({ latestVersion, updateType }) => {
  const handleDownloadClick = async () => {
    try {
      const baseUrl = getBaseUrl()
      const downloadUrl = `${baseUrl}${baseUrl.includes('eiplite') ? '' : '/webassist'}/webAssistant/index.html#/download`;
      console.log('downloadUrl', downloadUrl)
      await chrome.tabs.create({
        url: downloadUrl,
      })
    } catch (error) {
      console.error('Failed to open download page:', error)
      console.error('Download page navigation failed')
    }
  }

  const handleSkipClick = () => {
    if (latestVersion) {
      try {
        const skippedVersionInfo = {
          version: latestVersion,
          skipped: true,
          timestamp: Date.now()
        }
        localStorage.setItem('skippedVersionInfo', JSON.stringify(skippedVersionInfo))
        window.location.reload()
      } catch (error) {
        console.error('跳过版本时出错:', error)
      }
    }
  }

  return (
    <div className="updateVersionContainer">
      <img className="updateImg" src={update} alt="update" />
      <div className="title">插件版本更新</div>
      <div className="downloadBtn" onClick={handleDownloadClick}>点击下载</div>
      {updateType === 1 && ( // updateType === 1 表示非强制更新
        <div className="skipBtn" onClick={handleSkipClick}>跳过</div>
      )}
    </div>
  )
}

export default UpdateVersion