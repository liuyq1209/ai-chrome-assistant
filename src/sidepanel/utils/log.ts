import { isPrd } from '@src/common/utils'
import { init } from '@ht/xlog'

init({
  from: 'HtscAiExtension',
  types: ['fetch', 'unhandledrejection', 'windowError'],
  myTrackConfig: {
    // 项目信息配置，数据是上报到数智中台，需要去数智中台申请一个项目（product_id和product_name）
    product_id: '366',
    product_name: 'Web开发平台',
    channel_env: isPrd ? 'prd_outer' : 'prd_outer_test', // 上报环境
  },
})
