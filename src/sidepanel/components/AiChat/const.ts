import { type NavbarProps } from '@ht/chatui'
import { type GuidePageProps } from '@ht/chatui'

// 头部导航栏配置
export const navbar: NavbarProps = {
  showCloseButton: false, // 是否显示关闭按钮
}
// 欢迎页配置
export const welcome: GuidePageProps = {
  keyboardShow: false,
  title: 'Hi～我是HTSC AI',
  subtitle: '作为您的智能助手，可以为您答疑解惑',
}

export const placeholder = '欢迎来到HTSC AI，您可以问我任何问题'
