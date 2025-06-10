import buildApi from '@src/utils/api'

const BFF_SERVER = 'http://168.63.85.222'

export const logIn = buildApi('POST', `${BFF_SERVER}/web-gw/login`, {
  isNeedFullResponse: true,
})
