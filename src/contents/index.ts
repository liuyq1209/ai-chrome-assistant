/**
 * 向页面注入脚本
 */

import type { PlasmoCSConfig } from 'plasmo'

export const config: PlasmoCSConfig = {
  matches: ['<all_urls>'],
}

window.addEventListener('load', () => {
  console.log('wgs-------------111----------')

  document.body.style.background = 'pink'
})
