import React, { useState, useEffect } from 'react'
import { Select } from 'antd'
import huaTechIcon from '../../../../assets/huatech.png'
import * as styles from './index.module.less'

// 搜索来源选项接口
interface SearchSourceOption {
  id: string
  label: string
  icon: React.ReactNode
  selected: boolean
}

// 组件 Props 接口
interface InternalCombinedSearchProps {
  value?: string[]
  onChange?: (value: string[]) => void
  className?: string
}

const InternalCombinedSearch: React.FC<InternalCombinedSearchProps> = ({
  value = [],
  onChange,
  className
}) => {
  const [selectedSources, setSelectedSources] = useState<string[]>(value)

  // 搜索来源选项数据
  const searchSources: SearchSourceOption[] = [
    // {
    //   id: 'qa',
    //   label: 'QA搜索',
    //   icon: <HomeOutlined />,
    //   selected: selectedSources.includes('qa')
    // },
    // {
    //   id: 'cloud-docs',
    //   label: '云文档',
    //   icon: <FileTextOutlined />,
    //   selected: selectedSources.includes('cloud-docs')
    // },
    // {
    //   id: 'paas-docs',
    //   label: 'PaaS文档',
    //   icon: <StarOutlined />,
    //   selected: selectedSources.includes('paas-docs')
    // },
    {
      id: 'huatech',
      label: '技术社区搜索',
      icon: <img src={huaTechIcon} alt="" />,
      selected: selectedSources.includes('tech-community')
    },
    {
      id: 'wiki',
      label: 'Wiki搜索',
      icon: <img src="http://wiki.htzq.htsc.com.cn/images/logo/default-space-logo.svg" alt="" />,
      selected: selectedSources.includes('wiki')
    }
  ]

  // 处理选择变更
  const handleChange = (newValues: string[]) => {
    setSelectedSources(newValues)
    onChange?.(newValues)
  }

  return (
    <div className={`${styles.searchSourceContainer} ${className || ''}`}>
      <Select
        className={styles.select}
        mode="multiple"
        suffixIcon={selectedSources.length > 0 ? (
          <span className={`${styles.suffixText} ant-select-selection-placeholder`}>搜索来源</span>
        ) : null}
        allowClear={false}
        removeIcon={null}
        filterOption={false}
        placeholder="搜索来源"
        value={selectedSources}
        onChange={handleChange}
        maxTagCount={2}
        maxTagPlaceholder={`+${selectedSources.length}`}
        options={searchSources.map((option) => ({
          value: option.id,
          label: (
            <div className={styles.optionContent}>
              <span className={styles.optionIcon}>
                {option.icon}
              </span>
              <span className={styles.optionLabel}>{option.label}</span>
            </div>
          )
        }))}
        tagRender={(tagProps) => {
          const { value } = tagProps
          const option = searchSources.find((o) => o.id === value)
          if (!option) return null
          return (
            <span className={styles.tagIcon} >
              {option.icon}
            </span>
          )
        }}
        dropdownMatchSelectWidth={false}
      />
    </div>
  )
}

export default InternalCombinedSearch
