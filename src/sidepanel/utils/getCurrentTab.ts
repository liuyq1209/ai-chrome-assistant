import { isExtensionPage } from '@src/common/utils'

const handleCurrentTab = async (messageApi) => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
  const currentTab = tabs[0]
  if (isExtensionPage(currentTab.url)) {
    messageApi.open({
      type: 'error',
      content: '不支持Chrome内置页面，请在其他页面尝试',
    })
    return
  }
  return currentTab
}
export default handleCurrentTab
