// 保存原始的fetch方法
const originalFetch = window.fetch

export default (messageApi) => {
  // 测试网络联通性
  async function testConnectivity(url: string): Promise<boolean> {
    try {
      const blankSubffixList = ['/collect/web/report', '/collect/web/config']
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 1000) // 设置超时时间为1秒

      if (blankSubffixList.some((blankSubffix) => url.endsWith(blankSubffix))) {
        return true
      }

      await originalFetch(url, {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-cache',
        signal: controller.signal,
      })

      clearTimeout(timeoutId)
      return true
    } catch (error) {
      messageApi.open({
        type: 'error',
        content: '网络不通，请在云桌面或连接HTSC重试！',
      })
      return false
    }
  }

  // 代理XHR请求
  function proxyXHR() {
    const originalXHROpen = XMLHttpRequest.prototype.open
    const originalXHRSend = XMLHttpRequest.prototype.send

    XMLHttpRequest.prototype.open = function (method: string, url: string) {
      // 保存请求信息
      this._requestInfo = { method, url }
      return originalXHROpen.apply(this, arguments as any)
    }

    XMLHttpRequest.prototype.send = async function () {
      if (!this._requestInfo)
        return originalXHRSend.apply(this, arguments as any)

      const { url } = this._requestInfo

      try {
        // 测试网络联通性
        const isConnected = await testConnectivity(url)

        if (!isConnected) {
          // 网络不通
          return
        }

        // 网络正常,继续发送请求
        return originalXHRSend.apply(this, arguments as any)
      } catch (eror) {}
    }
  }

  // 代理Fetch请求
  function proxyFetch() {
    window.fetch = async function (input: any) {
      try {
        const url = typeof input === 'string' ? input : input?.url

        // 使用原始的fetch方法测试网络联通性
        const isConnected = await testConnectivity(url)

        if (!isConnected) {
          // 网络不通
          return
        }

        // 使用原始的fetch方法发送请求
        return originalFetch.apply(this, arguments as any)
      } catch (error) {}
    }
  }

  proxyXHR()
  proxyFetch()
}
