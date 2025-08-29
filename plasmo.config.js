import { defineConfig } from "plasmo"

export default defineConfig({
  // 配置 webpack 别名
  bundler: {
    webpack: {
      resolve: {
        alias: {
          '@ht/chatui-beta18': '@ht/chatui-beta18'
        }
      }
    }
  }
})
