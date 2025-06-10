import { compareVersions } from '@src/utils'
import { MessageType, type ILatestVersionInfo, type TMessage } from '@src/const'

const CHECK_INTERVAL = 1 * 60 * 60 // 每1小时检查一次
const UPDATE_CHECH_KEY = 'htscAiUpdateCheck'

// 监听来自sidepanel的消息
chrome.runtime.onMessage.addListener((message) => {
  // 停止更新通知
  if (message.type === MessageType.STOP_UPDATE_NOTIFICATION) {
    chrome.alarms.clear(UPDATE_CHECH_KEY)
  }
})

// 检查插件更新函数
async function checkForUpdate() {
  try {
    // 获取当前版本
    const currentVersion = chrome.runtime.getManifest().version

    // 从服务端获取最新版本信息
    // const response = await fetch(
    //   'https://your-update-server.com/api/latest-version'
    // )
    // const latestVersionInfo: LatestVersionInfo = await response.json()
    const latestVersionInfo = {
      version: '1.0.0',
      downloadUrl:
        'https://img1.baidu.com/it/u=2259444725,4182202579&fm=253&fmt=auto&app=120&f=JPEG?w=800&h=1066',
      title: '新版本可用',
      description: '建议您更新到最新版本以获取新功能和改进。',
    }
    const { version } = latestVersionInfo || {}

    // 如果当前版本小于最新版本，说明有更新
    if (compareVersions(currentVersion, version) < 0) {
      chrome.runtime.sendMessage({
        type: MessageType.EXTENSION_UPDATE,
        data: latestVersionInfo,
      } as TMessage<ILatestVersionInfo>)
    }
  } catch (error) {
    console.error('check update error:', error)
  }
}

chrome.alarms.create(UPDATE_CHECH_KEY, {
  periodInMinutes: CHECK_INTERVAL / 60, // 以分钟为单位
})

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === UPDATE_CHECH_KEY) {
    // checkForUpdate() // 检查更新
  }
})
