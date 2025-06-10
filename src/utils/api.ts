import axios from 'axios'
import { store } from '@src/store'

function buildApi<Req extends Record<string, any> | void, Res>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  options?: {
    transform?: (res: any) => Res
    baseUrl?: string
    isNeedFullResponse?: boolean
    timeout?: number // 添加超时时间选项，单位为毫秒
  }
) {
  return async (params?: Req) => {
    let sendParams,
      reqUrl = url
    if (typeof params === 'object') {
      sendParams = { ...params }
      reqUrl = url.replace(/:(\w+)/g, (_match, p1) => {
        delete sendParams![p1]
        return params[p1]
      })
    }

    // 用户登录token
    const token = store.getState()?.userInfo?.token
    const ret = await axios({
      method,
      url: `${options?.baseUrl ? options?.baseUrl : ''}${reqUrl}`,
      params: method === 'GET' ? sendParams : null,
      data: method !== 'GET' ? sendParams : null,
      timeout: options?.timeout || 10 * 1000, // 设置默认超时时间为10秒
      headers: {
        'x-web-system-id': 'ai-coding', // 系统id，后面替换为htsc-ai-extension
        'x-web-heim-token': token,
      },
    }).catch((err) => {
      throw err
    })
    if (ret.data.error) {
      throw ret.data.error
    }
    if (options?.isNeedFullResponse) {
      return ret
    }
    return options?.transform ? options.transform(ret.data) : (ret.data as Res)
  }
}

export default buildApi
