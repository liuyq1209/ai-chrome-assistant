import { isExtensionPage } from '@src/common/utils'
import { EIP_CONFIG } from '@src/common/const'
import { fetchAndStoreWikiAuth } from '@src/common/utils/wikiAuth'


export const getCurrentTab = async (messageApi?: any) => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
  const currentTab = tabs[0]
  if (isExtensionPage(currentTab.url)) {
    messageApi?.open({
      type: 'error',
      content: '不支持Chrome内置页面，请在其他页面尝试',
    })
    return
  }
  return currentTab
}

// 检查登录状态函数
export const checkLoginStatus = (callback: (isLoggedIn: boolean, data: any) => void) => {
  chrome.cookies.get({ url: EIP_CONFIG.BASE_URL + '/', name: EIP_CONFIG.TOKEN_NAME }, function (cookie) {
    console.log('cookie is ', cookie)
    if (cookie && cookie.value) {
      // 统一使用AUTH_API接口
      const apiUrl = EIP_CONFIG.AUTH_API
      const method = 'POST' // 所有环境都使用POST请求

      console.log(`使用登录验证接口: ${apiUrl}, 方法: ${method}`)

      fetch(apiUrl, {
        method: method,
        credentials: 'include',
        headers: {
          'Cookie': `${EIP_CONFIG.TOKEN_NAME}=` + cookie.value
        }
      })
        .then(response => {
          // 获取响应体内容
          return response.json().then(data => {
            console.log('响应体内容:', data);
            return { response, data };
          }).catch(err => {
            // console.error('解析响应失败:', err);
            return { response, data: null };
          });
        })
        .then(async (result) => {
          // 统一使用老格式的成功判断逻辑：response.ok和有数据表示成功
          const isSuccess = result.response.ok && result.data

          if (isSuccess) {
            console.log('登录验证成功:', result.data)

            // 统一使用老格式，无需数据转换
            console.log('使用统一的数据格式，无需转换')

            // EIP验证成功后，异步获取并存储wiki认证信息（不阻塞主流程）
            // fetchAndStoreWikiAuth().catch(error => {
            //   console.error('获取Wiki认证信息失败，但不影响EIP登录:', error)
            // })

            callback(true, result.data);
          } else {
            callback(false, null);
          }
        })
        .catch(err => {
          console.error('登录验证失败:', err);
          callback(false, null);
        });
    } else {
      callback(false, null);
    }
  });
}
