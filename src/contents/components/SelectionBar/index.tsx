import React, { useState, useEffect } from 'react'
import AIProcessModal from '../AIProcessModal'
import * as styles from './index.module.less'
import '../../utils/testAIService'

interface SelectionBarProps {
  selectedText: string
  onAction: (action: string) => void
  onClose: () => void
}

const SelectionBar: React.FC<SelectionBarProps> = ({
  selectedText,
  onAction,
  onClose,
}) => {
  const [showDropdown, setShowDropdown] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [currentAction, setCurrentAction] = useState('')
  const [modalPosition, setModalPosition] = useState({ x: 0, y: 0 })

  console.log(
    'SelectionBar render: showDropdown =',
    showDropdown,
    'showModal =',
    showModal
  )

  useEffect(() => {
    console.log('SelectionBar: showDropdown state changed to:', showDropdown)
  }, [showDropdown])

  const handleAction = (action: string) => {
    // AI处理类操作显示弹窗
    const aiActions = [
      'summary',
      'translate',
      'abbreviate',
      'expand',
      'polish',
      'correct',
    ]

    if (aiActions.includes(action)) {
      setCurrentAction(action)
      setShowModal(true)
      setShowDropdown(false)

      // 计算弹窗位置（使用与原来工具栏相同的定位逻辑）
      const selection = window.getSelection()
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0)
        const rect = range.getBoundingClientRect()

        // 使用与 WebAssistantManager.positionSelectionBar 相同的逻辑
        const offsetY = 8
        const modalWidth = 480 // AI弹窗的实际宽度（与CSS中的width保持一致）
        const modalHeight = 400 // AI弹窗的估算高度

        let left = rect.left
        let top = rect.bottom + offsetY

        // 确保弹窗不会超出视窗右边界
        const viewportWidth = window.innerWidth
        if (left + modalWidth > viewportWidth) {
          left = rect.right - modalWidth
        }

        // 确保弹窗不会超出视窗下边界
        const viewportHeight = window.innerHeight
        if (top + modalHeight > viewportHeight) {
          top = rect.top - modalHeight - offsetY
        }

        // 确保不会超出左边界和上边界
        left = Math.max(5, left)
        top = Math.max(5, top)

        setModalPosition({
          x: left,
          y: top,
        })
      }
    } else {
      // 其他操作保持原有逻辑
      onAction(action)
      if (action !== 'open-panel') {
        onClose()
      }
    }
  }

  const toggleDropdown = (e: React.MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    e.nativeEvent.stopImmediatePropagation() // 阻止原生事件的立即传播
    console.log(
      'Toggling dropdown, current state:',
      showDropdown,
      'will become:',
      !showDropdown
    )
    setShowDropdown(!showDropdown)
  }

  const handleModalClose = () => {
    setShowModal(false)
    setCurrentAction('')
    onClose() // 同时关闭SelectionBar
  }

  return (
    <>
      <div className={styles.selectionContainer}>
        {/* 箭头指向选中文本 */}
        <div className={styles.selectionArrow} />

        <div className={styles.selectionBar}>
          <div
            className={styles.selectionIcon}
            onClick={(e) => {
              e.stopPropagation()
              e.preventDefault()
              handleAction('open-panel')
            }}
            onMouseDown={(e) => {
              e.stopPropagation()
              e.preventDefault()
            }}
            title="AI助手"
          >
            {/* <img
          src={browser.runtime.getURL('assets/icon.png')}
          alt="AI"
        /> */}
          </div>

          <div
            className={styles.selectionButton}
            onClick={(e) => {
              e.stopPropagation()
              e.preventDefault()
              handleAction('summary')
            }}
            onMouseDown={(e) => {
              e.stopPropagation()
              e.preventDefault()
            }}
          >
            {/* <img
          src={browser.runtime.getURL('assets/summary-icon.svg')}
          alt="总结"
        /> */}
            <span>总结</span>
          </div>

          <div
            className={styles.selectionButton}
            onClick={(e) => {
              e.stopPropagation()
              e.preventDefault()
              handleAction('translate')
            }}
            onMouseDown={(e) => {
              e.stopPropagation()
              e.preventDefault()
            }}
          >
            {/* <img
          src={browser.runtime.getURL('assets/translate-icon.svg')}
          alt="翻译"
        /> */}
            <span>翻译</span>
          </div>

          <div className={styles.selectionMore}>
            <div
              className={styles.selectionDots}
              onClick={toggleDropdown}
              onMouseDown={(e) => {
                e.stopPropagation()
                e.preventDefault()
              }}
              onMouseUp={(e) => {
                e.stopPropagation()
                e.preventDefault()
              }}
            >
              ⋮
            </div>
            {showDropdown && (
              <div
                className={styles.selectionDropdown}
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  className={styles.selectionDropdownItem}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleAction('abbreviate')
                  }}
                >
                  缩写
                </div>
                <div
                  className={styles.selectionDropdownItem}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleAction('expand')
                  }}
                >
                  扩写
                </div>
                <div
                  className={styles.selectionDropdownItem}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleAction('polish')
                  }}
                >
                  润色
                </div>
                <div
                  className={styles.selectionDropdownItem}
                  onClick={(e) => {
                    e.stopPropagation()
                    handleAction('correct')
                  }}
                >
                  修正
                </div>
              </div>
            )}
          </div>

          {/* 分隔线 */}
          <div className={styles.selectionDivider} />

          <div
            className={styles.selectionClose}
            onClick={(e) => {
              e.stopPropagation()
              e.preventDefault()
              onClose()
            }}
            onMouseDown={(e) => {
              e.stopPropagation()
              e.preventDefault()
            }}
            title="关闭"
          >
            ×
          </div>
        </div>
      </div>

      {/* AI处理弹窗 */}
      <AIProcessModal
        isVisible={showModal}
        selectedText={selectedText}
        actionType={currentAction}
        onClose={handleModalClose}
        position={modalPosition}
      />
    </>
  )
}

export default SelectionBar
