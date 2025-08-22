import { Route, Routes } from 'react-router-dom'
import { routesConfig } from './config'

export default () => {
  return (
    <Routes>
      {Object.values(routesConfig).map(({ path, Component }) => {
        return (
          <Route
            key={path}
            path={path}
            element={<Component />}
          />
        )
      })}
    </Routes>
  )
}
