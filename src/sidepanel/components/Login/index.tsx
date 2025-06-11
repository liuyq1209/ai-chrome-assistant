import { useState } from 'react'
import { Form, Button, Input, notification } from 'antd/es'
import { MehOutlined } from '@src/common/Icons'
import { useAppDispatch } from '@src/store'
import { logIn } from '@src/sidepanel/apis'
import { handleUserInfo, handleToken } from '@src/store/userInfo'
import { chatLogo } from '@src/common/images'
import './style.less'

export default () => {
  const [api, contextHolder] = notification.useNotification()
  const [form] = Form.useForm()
  const dispatch = useAppDispatch()
  const [loading, setLoading] = useState(false)

  const handleLogin = async (values: any) => {
    setLoading(true)
    const { username, password } = values
    const result: any = await logIn({ username, password }).catch((err) => err)
    if (result?.data?.code !== 0) {
      api.open({
        message:
          result?.code === 'ECONNABORTED'
            ? '请求超时，请连接HTSC重试！'
            : '登录失败，请重试！',
        description: '',
        closeIcon: null,
        icon: <MehOutlined />,
        className: 'login-error',
      })
      setLoading(false)
      return
    }
    const user = result?.data?.data
    const token = result?.headers?.get('web-heim-token')
    if (user) {
      dispatch(handleUserInfo(user))
      dispatch(handleToken(token))
    }
    setLoading(false)
  }

  return (
    <div className="login">
      <img src={chatLogo} className="chat-logo" />
      <Form
        layout="vertical"
        form={form}
        onFinish={handleLogin}
        className="login-form"
      >
        <Form.Item
          label="工号"
          name="username"
          rules={[
            {
              required: true,
              message: '工号不能为空',
            },
          ]}
        >
          <Input placeholder="请输入工号" />
        </Form.Item>
        <Form.Item
          label="密码"
          name="password"
          rules={[
            {
              required: true,
              message: '密码不能为空',
            },
          ]}
        >
          <Input.Password placeholder="请输入密码" />
        </Form.Item>
        <Form.Item>
          <div className="login-button-container">
            <Button
              className="login-button"
              type="primary"
              htmlType="submit"
              loading={loading}
            >
              登录
            </Button>
          </div>
        </Form.Item>
      </Form>
      {contextHolder}
    </div>
  )
}
