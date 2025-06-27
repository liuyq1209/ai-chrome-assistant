import { useEffect } from 'react'
import { Route, Routes, useNavigate } from 'react-router-dom'
import { useUserInfo, useToolType } from '@src/common/hooks'
import { routesConfig } from './config'

export default () => {
  const navigation = useNavigate()
  const { userInfo } = useUserInfo()
  const { isTools } = useToolType()

  useEffect(() => {
    // 如果没有登录，则跳转到登录页面
    if (!userInfo?.username) {
      navigation(routesConfig.login.path)
      return
    }

    // 插件默认初始路由是/，如果是工具tab需要跳转到工具页面
    if (isTools) {
      navigation(routesConfig.tools.path)
    }
  }, [])

  return (
    <Routes>
      {Object.values(routesConfig).map(({ path, Component }) => {
        return <Route key={path} path={path} element={<Component />} />
      })}
    </Routes>
  )
}
