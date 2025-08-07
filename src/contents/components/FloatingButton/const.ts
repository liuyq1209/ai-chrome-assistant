import { browser } from 'webextension-polyfill-ts'

interface IMenuItem {
  title: string
  icon: string
  action: string
}

const menuItems: IMenuItem[] = [
  {
    title: '总结此页面',
    icon: browser.runtime.getURL('assets/icon.png'),
    action: '总结此页面',
  },
  {
    title: '截图',
    icon: browser.runtime.getURL('assets/icon.png'),
    action: '截图',
  },
  {
    title: '翻译',
    icon: browser.runtime.getURL('assets/icon.png'),
    action: '翻译',
  },
]

export { menuItems }
