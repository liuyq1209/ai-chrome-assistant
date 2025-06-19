import { useEffect } from 'react'
import { Route, Routes, useNavigate } from 'react-router-dom'
import { useUserInfo, useToolType } from '@src/common/hooks'
import Login from '@src/sidepanel/components/Login'
import { routesConfig } from './config'

export default () => {
  const navigation = useNavigate()
  const { userInfo } = useUserInfo()
  const { isTools } = useToolType()

  useEffect(() => {
    if (isTools) {
      navigation(routesConfig.tools.path)
    }
  }, [])

  if (userInfo?.username) {
    return (
      <Routes>
        {Object.values(routesConfig).map(({ path, Component }) => {
          return <Route key={path} path={path} element={<Component />} />
        })}
      </Routes>
    )
  }

  return <Login />
}
