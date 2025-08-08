import { browser } from 'webextension-polyfill-ts'
import { EFloatButtonActionType } from '@src/common/const'

export const blankNodeList = [
  'SCRIPT',
  'STYLE',
  'LINK',
  'SVG',
  'KBD',
  'PRE',
  'IMG',
  'PATH',
  'VIDEO',
  'AUDIO',
  'SOURCE',
  'CANVAS',
  'IFRAME',
  'CODE',
  'FOOTER',
  'NAV',
] // 不需要翻译的标签

export const ELE_MIN_WIDTH = 4 // 最小宽度

export const translateClassname = {
  translateIcon: 'translate-icon',
  translationResult: 'translation-result',
}

/**
 * 浮动球菜单列表
 */
interface IFloatButtonMenuItem {
  title: string
  icon: string
  action: EFloatButtonActionType
}

export const menuItems: IFloatButtonMenuItem[] = [
  {
    title: '总结此页面',
    icon: browser.runtime.getURL('assets/icon.png'),
    action: EFloatButtonActionType.Summary,
  },
  {
    title: '截图',
    icon: browser.runtime.getURL('assets/icon.png'),
    action: EFloatButtonActionType.Screenshot,
  },
  {
    title: '翻译',
    icon: browser.runtime.getURL('assets/icon.png'),
    action: EFloatButtonActionType.Translate,
  },
]
