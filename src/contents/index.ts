/**
 * 向页面注入脚本
 */

import type { PlasmoCSConfig } from 'plasmo'
import './scripts/injectTranslate' // 添加翻译脚本

export const config: PlasmoCSConfig = {
  matches: ['<all_urls>'],
}
