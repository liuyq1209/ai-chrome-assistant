/**
 * 侧边栏功能（Side Panel）是在 Chrome 114 版本后才添加的新功能
 */
import { useState } from 'react'

function IndexSidePanel() {
  const [data, setData] = useState('')

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        padding: 16,
        width: 300,
      }}
    >
      <h2>
        Welcome to your111
        <a href="https://www.plasmo.com" target="_blank">
          {' '}
          Plasmo
        </a>{' '}
        Extension!
      </h2>
      <input onChange={(e) => setData(e.target.value)} value={data} />
      <a href="https://docs.plasmo.com" target="_blank">
        View Docs
      </a>
    </div>
  )
}

export default IndexSidePanel
