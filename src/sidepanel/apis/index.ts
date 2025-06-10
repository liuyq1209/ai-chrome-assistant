import buildApi from '@src/utils/api'

const BFF_SERVER = 'http://168.64.26.85'

export const logIn = buildApi('POST', `${BFF_SERVER}/web-gw/login`, {
  isNeedFullResponse: true,
  timeout: 1.5 * 1000,
})
