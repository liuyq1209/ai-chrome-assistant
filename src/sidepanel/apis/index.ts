import { buildApi, LOGIN_SERVER } from '@src/common/utils'

export const logIn = buildApi('POST', `${LOGIN_SERVER}/web-gw/login`, {
  isNeedFullResponse: true,
  timeout: 1.5 * 1000,
})
