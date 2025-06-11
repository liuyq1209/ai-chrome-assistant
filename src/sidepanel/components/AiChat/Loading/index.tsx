import { Spin } from 'antd/es'

export default () => {
  return (
    <Spin
      tip="Loading"
      size="large"
      style={{ width: '100%', marginTop: '40vh' }}
    ></Spin>
  )
}
