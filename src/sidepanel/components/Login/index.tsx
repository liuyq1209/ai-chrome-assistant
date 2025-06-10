import { Form, Button, Input, notification } from 'antd/es'
import { MehOutlined } from '@ant-design/icons'
import { useAppDispatch } from '@src/store'
import { logIn } from '@src/sidepanel/apis'
import { handleUserInfo, handleToken } from '@src/store/userInfo'
import './style.less'

export default () => {
  const [api, contextHolder] = notification.useNotification()
  const [form] = Form.useForm()
  const dispatch = useAppDispatch()

  const handleLogin = async (values: any) => {
    console.log('Success:-----------------------', values)
    const { username, password } = values
    const result: any = await logIn({ username, password })
    if (result?.data?.code !== 0) {
      api.open({
        message: '登录失败，请重试！',
        description: '',
        closeIcon: null,
        icon: <MehOutlined style={{ color: '#ff0000' }} />,
      })
      return
    }
    const user = result?.data?.data
    const token = result?.headers?.get('web-heim-token')
    if (user) {
      dispatch(handleUserInfo(user))
      dispatch(handleToken(token))
    }
  }

  return (
    <div className="login">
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
            <Button className="login-button" type="primary" htmlType="submit">
              登录
            </Button>
          </div>
        </Form.Item>
      </Form>
      {contextHolder}
    </div>
  )
}
