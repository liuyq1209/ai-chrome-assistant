import { buildApi } from '@src/common/utils'

// 这里可以添加其他API
import { buildApi, isPrd } from '@src/common/utils'
import { SERVERS_CONFIG } from '@src/common/const'

// 登录服务
export const logIn = buildApi(
  'POST',
  `${isPrd ? SERVERS_CONFIG.LOGIN_PRD : SERVERS_CONFIG.LOGIN_DEV}/web-gw/login`,
  {
    isNeedFullResponse: true,
    timeout: 1.5 * 1000,
  }
)
