import { Form, Button, Input, message } from 'antd/es'
import { useNavigate } from 'react-router-dom'
import { useAppDispatch, handleUserInfo, handleToken } from '@src/store'
import { logIn } from '@src/sidepanel/apis'
import { chatLogo } from '@src/common/images'
import { routesConfig } from '@src/sidepanel/routes/config'
import './style.less'

export default () => {
  const navigation = useNavigate()
  const [messageApi, contextHolder] = message.useMessage()
  const [form] = Form.useForm()
  const dispatch = useAppDispatch()

  const handleLogin = async (values: any) => {
    const { username, password } = values
    const result: any = await logIn({ username, password }).catch((err) => err)
    const user = result?.data?.data
    if (result?.data?.code !== 0 || !user) {
      messageApi.open({
        type: 'error',
        content: '登录失败，请重试！',
      })
      return
    }

    const token = result?.headers?.get('web-heim-token')

    dispatch(handleUserInfo(user))
    dispatch(handleToken(token))
    navigation(routesConfig.home.path) // 登录成功，跳转到首页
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
