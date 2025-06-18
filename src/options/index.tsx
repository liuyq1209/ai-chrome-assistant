/**
 * 右键点击chrome插件时弹出的页面
 */
import { ThemeProvider } from '@src/theme'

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
        <h1>Welcome to your HTSC AI Extension!</h1>
      </div>
    </ThemeProvider>
  )
}

export default IndexOption
