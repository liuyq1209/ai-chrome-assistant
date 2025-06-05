/**
 * 右键点击chrome插件时弹出的页面
 */
import { ThemeProvider } from '@src/theme'
import Button from 'antd/es/button'

function IndexOption() {
  return (
    <ThemeProvider>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          padding: 16,
        }}
      >
        <h1>
          Welcome to your <a href="https://www.plasmo.com">Plasmo-wgs</a>{' '}
          Extension!
        </h1>
        <Button type="primary">Fascsssingoptions</Button>
      </div>
    </ThemeProvider>
  )
}

export default IndexOption
