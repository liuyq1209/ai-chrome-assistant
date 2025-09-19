import { isExtensionPage } from '@src/common/utils'
import { EIP_CONFIG } from '@src/common/const'
import { fetchAndStoreWikiAuth } from '@src/common/utils/wikiAuth'

// 响应格式转换函数：将新接口的标准格式转换为原有的老格式
const transformNewApiToOldFormat = (newData: any) => {
  const result = newData.Result || newData

  return {
    "userId": result.UserName || "",  // UserName: "018745" → userId
    "userName": result.DisplayName || "",  // DisplayName: "田能宇" → userName
    "accessToken": result.FakeToken || "",  // FakeToken → accessToken
    "smallPhotoUrl": "",
    "largePhotoUrl": "",
    "mobile": "18900000000", // 默认值，新接口可能没有这个字段
    "landlineTelehpone": "025-00000000", // 默认值
    "email": result.Email || "",
    "pinyinName": null,
    "hrState": null,
    "state": result.Status ? result.Status.toString() : "1",
    "userHrPositions": [
      {
        "userId": result.UserName || "",  // 保持一致
        "userName": result.DisplayName || "",  // 保持一致
        "jobCode": "6692", // 默认值，新接口可能没有这些字段
        "jobName": "前端开发工程师",
        "deptCode": "ZZ001014",
        "deptName": "信息技术部",
        "jobLevel": null,
        "positionType": "0",
        "primaryPostion": "HR_PRIMARY_POSITION",
        "workCity": ""
      }
    ],
    "userType": "1"
  }
}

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
  // 获取该域名下的所有cookies
  chrome.cookies.getAll({ url: EIP_CONFIG.BASE_URL + '/' }, function (cookies) {
    console.log('所有cookies:', cookies)

    // 检查是否有TOKEN_NAME cookie（用于验证是否登录）
    const tokenCookie = cookies.find(cookie => cookie.name === EIP_CONFIG.TOKEN_NAME)

    if (tokenCookie && tokenCookie.value && cookies.length > 0) {
      // 将所有cookies拼接成cookie字符串
      const cookieString = cookies
        .map(cookie => `${cookie.name}=${cookie.value}`)
        .join('; ')

      console.log('拼接的cookie字符串:', cookieString)

      // 判断是否为生产环境，使用不同的接口
      const isProd = process.env.PLASMO_TAG === 'prod'
      const apiUrl = isProd && EIP_CONFIG.CHECK_LOGIN_API ? EIP_CONFIG.CHECK_LOGIN_API : EIP_CONFIG.AUTH_API
      const method = isProd && EIP_CONFIG.CHECK_LOGIN_API ? 'GET' : 'POST'

      console.log(`使用${isProd ? '生产' : '测试'}环境接口: ${apiUrl}, 方法: ${method}`)

      fetch(apiUrl, {
        method: method,
        credentials: 'include',
        headers: {
          'Cookie': cookieString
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
          if (result.response.ok && result.data) {
            console.log('登录验证成功:', result.data)

            // 如果是生产环境的新接口，需要转换标准格式为老格式
            let transformedData = result.data
            if (isProd && EIP_CONFIG.CHECK_LOGIN_API) {
              // 生产环境：新接口返回标准格式，转换为老格式
              transformedData = transformNewApiToOldFormat(result.data)
              console.log('生产环境新接口数据转换为老格式:', transformedData)
            } else {
              // 测试环境：老接口直接返回老格式，无需转换
              console.log('测试环境使用老接口，数据格式保持不变')
            }

            // EIP验证成功后，异步获取并存储wiki认证信息（不阻塞主流程）
            // fetchAndStoreWikiAuth().catch(error => {
            //   console.error('获取Wiki认证信息失败，但不影响EIP登录:', error)
            // })

            callback(true, transformedData);
          } else {
            callback(false, null);
          }
        })
        .catch(err => {
          console.error('登录验证失败:', err);
          callback(false, null);
        });
    } else {
      console.log('未找到有效的认证cookie或cookies为空')
      callback(false, null);
    }
  });
}
