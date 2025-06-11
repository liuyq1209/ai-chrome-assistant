export const isPrd = process.env.NODE_ENV === 'production'
export const isDev = process.env.NODE_ENV === 'development'

// 登录服务
export const LOGIN_SERVER = isPrd
  ? 'http://168.64.26.85'
  : 'http://168.63.85.222'
