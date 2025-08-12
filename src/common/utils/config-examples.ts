/**
 * 配置信息获取示例
 * 展示如何使用storage工具函数获取各种配置信息
 */

import {
  getStorageData,
  getAllConfig,
  getConfigSummary,
  STORAGE_KEYS,
} from './storage'
import type { StorageData } from './storage'

/**
 * 示例1: 获取单个配置项
 */
export const getSingleConfig = async () => {
  try {
    // 获取悬浮窗设置
    const result = await getStorageData([STORAGE_KEYS.ALWAYS_FLOAT])
    console.log('悬浮窗设置:', result[STORAGE_KEYS.ALWAYS_FLOAT])
    
    // 获取翻译设置
    const translationResult = await getStorageData([STORAGE_KEYS.TRANSLATION_DEFAULT_TARGET_LANGUAGE])
    console.log('翻译目标语言:', translationResult[STORAGE_KEYS.TRANSLATION_DEFAULT_TARGET_LANGUAGE])
    
    return result
  } catch (error) {
    console.error('获取单个配置失败:', error)
  }
}

/**
 * 示例2: 获取多个配置项
 */
export const getMultipleConfigs = async () => {
  try {
    const result = await getStorageData([
      STORAGE_KEYS.ALWAYS_FLOAT,
      STORAGE_KEYS.SELECTION_ALWAYS_SHOW,
      STORAGE_KEYS.TRANSLATION_DEFAULT_TARGET_LANGUAGE,
    ])
    
    console.log('多个配置:', {
      alwaysFloat: result[STORAGE_KEYS.ALWAYS_FLOAT],
      selectionAlwaysShow: result[STORAGE_KEYS.SELECTION_ALWAYS_SHOW],
      translationLanguage: result[STORAGE_KEYS.TRANSLATION_DEFAULT_TARGET_LANGUAGE],
    })
    
    return result
  } catch (error) {
    console.error('获取多个配置失败:', error)
  }
}

/**
 * 示例3: 获取所有配置
 */
export const getAllConfigs = async (): Promise<StorageData | null> => {
  try {
    const allConfig = await getAllConfig()
    console.log('所有配置:', allConfig)
    
    // 可以进一步处理配置信息
    const configInfo = {
      // 悬浮窗相关
      floating: {
        alwaysFloat: allConfig[STORAGE_KEYS.ALWAYS_FLOAT],
        disabledWebsites: allConfig[STORAGE_KEYS.DISABLED_WEBSITES],
      },
      // 划选工具相关
      selection: {
        alwaysShow: allConfig[STORAGE_KEYS.SELECTION_ALWAYS_SHOW],
        mode: allConfig[STORAGE_KEYS.SELECTION_MODE],
      },
      // 翻译相关
      translation: {
        defaultTargetLanguage: allConfig[STORAGE_KEYS.TRANSLATION_DEFAULT_TARGET_LANGUAGE],
      },
    }
    
    console.log('配置信息摘要:', configInfo)
    return allConfig
  } catch (error) {
    console.error('获取所有配置失败:', error)
    return null
  }
}

/**
 * 示例4: 获取配置摘要
 */
export const getConfigSummaryExample = async () => {
  try {
    const summary = await getConfigSummary()
    console.log('配置摘要:', summary)
    
    // 根据摘要信息做进一步处理
    if (summary.disabledWebsitesCount > 0) {
      console.log(`有 ${summary.disabledWebsitesCount} 个网站被禁用悬浮窗`)
    }
    
    if (summary.translationDefaultTargetLanguage !== 'zh') {
      console.log(`翻译默认语言设置为: ${summary.translationDefaultTargetLanguage}`)
    }
    
    return summary
  } catch (error) {
    console.error('获取配置摘要失败:', error)
  }
}

/**
 * 示例5: 在React组件中使用
 */
export const useConfigInComponent = () => {
  // 在React组件中，你可以这样使用：
  
  // 1. 获取特定配置
  const getFloatingConfig = async () => {
    const result = await getStorageData([STORAGE_KEYS.ALWAYS_FLOAT])
    return result[STORAGE_KEYS.ALWAYS_FLOAT]
  }
  
  // 2. 获取翻译配置
  const getTranslationConfig = async () => {
    const result = await getStorageData([STORAGE_KEYS.TRANSLATION_DEFAULT_TARGET_LANGUAGE])
    return result[STORAGE_KEYS.TRANSLATION_DEFAULT_TARGET_LANGUAGE]
    }
  
  // 3. 获取划选工具配置
  const getSelectionConfig = async () => {
    const result = await getStorageData([
      STORAGE_KEYS.SELECTION_ALWAYS_SHOW,
      STORAGE_KEYS.SELECTION_MODE,
    ])
    return {
      alwaysShow: result[STORAGE_KEYS.SELECTION_ALWAYS_SHOW],
      mode: result[STORAGE_KEYS.SELECTION_MODE],
    }
  }
  
  return {
    getFloatingConfig,
    getTranslationConfig,
    getSelectionConfig,
  }
}

/**
 * 示例6: 配置验证和默认值处理
 */
export const validateAndGetConfig = async () => {
  try {
    const config = await getAllConfig()
    
    // 验证配置完整性
    const requiredKeys = Object.values(STORAGE_KEYS)
    const missingKeys = requiredKeys.filter(key => config[key] === undefined)
    
    if (missingKeys.length > 0) {
      console.warn('缺少以下配置项:', missingKeys)
      
      // 设置默认值
      const defaults: Partial<StorageData> = {
        [STORAGE_KEYS.ALWAYS_FLOAT]: true,
        [STORAGE_KEYS.DISABLED_WEBSITES]: [],
        [STORAGE_KEYS.SELECTION_ALWAYS_SHOW]: true,
        [STORAGE_KEYS.SELECTION_MODE]: 'read',
        [STORAGE_KEYS.TRANSLATION_DEFAULT_TARGET_LANGUAGE]: 'zh',
      }
      
      // 只设置缺失的配置项
      const missingDefaults: Partial<StorageData> = {}
      missingKeys.forEach(key => {
        const typedKey = key as keyof StorageData
        if (defaults[typedKey] !== undefined) {
          missingDefaults[typedKey] = defaults[typedKey]
        }
      })
      
      if (Object.keys(missingDefaults).length > 0) {
        console.log('设置默认值:', missingDefaults)
        // 这里可以调用 setStorageData 来保存默认值
      }
    }
    
    return config
  } catch (error) {
    console.error('配置验证失败:', error)
    return null
  }
}
