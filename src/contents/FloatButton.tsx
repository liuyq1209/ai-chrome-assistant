import React, { useState, useRef, useEffect } from 'react'
import { Tooltip } from 'antd/es'
import { browser } from 'webextension-polyfill-ts'
import * as styles from './styles/floatButton.module.less'
import styleText from 'data-text:./styles/floatButton.module.less'
import useFloatingButtonPosition from './hooks/useFloatingButtonPosition'
import { menuItems } from './const'

interface FloatingButtonProps {
  onAction: (action: string) => void
}

const FloatingButton: React.FC<FloatingButtonProps> = ({ onAction }) => {
  const { position, setPosition, handlePositionChange } =
    useFloatingButtonPosition()
  const [isDragging, setIsDragging] = useState(false)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const buttonRef = useRef<HTMLDivElement>(null)

  const handleMouseDown = (e: React.MouseEvent) => {
    // 阻止默认行为和冒泡，防止与其他事件冲突
    e.preventDefault()
    e.stopPropagation()

    const rect = buttonRef.current?.getBoundingClientRect()
    // 计算鼠标在按钮内的相对位置
    if (rect) {
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      })
    }
    setIsDragging(true)
  }

  const handleMouseMove = (e: MouseEvent) => {
    if (isDragging) {
      // 获取窗口尺寸，更准确地计算位置
      const windowWidth = window.innerWidth
      const windowHeight = window.innerHeight

      // 考虑拖拽偏移量，使拖拽更自然
      const newRight = windowWidth - (e.clientX + dragOffset.x)
      const newTop = e.clientY - dragOffset.y

      // 添加边界限制，防止按钮被拖出屏幕
      const buttonSize = 40 // 按钮尺寸
      const minRight = 0
      const maxRight = windowWidth - buttonSize
      const minTop = 0
      const maxTop = windowHeight - buttonSize

      // 应用边界限制
      const boundedRight = Math.max(minRight, Math.min(newRight, maxRight))
      const boundedTop = Math.max(minTop, Math.min(newTop, maxTop))

      setPosition({ right: boundedRight, top: boundedTop })
    }
  }

  const handleMouseUp = () => {
    if (isDragging) {
      setIsDragging(false)

      // 保存当前位置到本地存储
      handlePositionChange(position)
    }
  }

  const handleAction = (action: string) => {
    onAction(action)
  }

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)

      return () => {
        document.removeEventListener('mousemove', handleMouseMove)
        document.removeEventListener('mouseup', handleMouseUp)
      }
    }
  }, [isDragging, handleMouseMove, handleMouseUp])

  return (
    <div
      ref={buttonRef}
      className={styles.floatingButton}
      style={{
        right: `${position.right}px`,
        top: `${position.top}px`,
      }}
      onMouseDown={handleMouseDown}
    >
      <div className={styles.floatingIcon}>
        <img src={browser.runtime.getURL('assets/icon.png')} alt="AI助手" />
      </div>

      <div className={`${styles.floatingMenu}`}>
        {menuItems.map((item) => {
          const { title, icon, action } = item
          return (
            <Tooltip
              key={title}
              overlayInnerStyle={{
                minHeight: '12px',
              }}
              placement="left"
              title={
                <div
                  style={{
                    fontSize: '10px',
                  }}
                >
                  {title}
                </div>
              }
            >
              <div
                className={styles.floatingMenuItem}
                onClick={() => handleAction(action)}
              >
                <img src={icon} alt={title} />
              </div>
            </Tooltip>
          )
        })}
      </div>
    </div>
  )
}

export const config = {
  matches: ['<all_urls>'],
  all_frames: false,
}

// 导出默认组件，Plasmo会自动渲染
export default FloatingButton

/**
 * plasmo框架自动调用getStyle将样式注入到plasmo-csui Shadow DOM
 */
export const getStyle = () => {
  const style = document.createElement('style')
  style.textContent = styleText
  return style
}
