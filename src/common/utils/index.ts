export * from './api'
export * from './env'

/**
 * 版本号比较
 * @param v1
 * @param v2
 * @returns
 */
export function compareVersions(v1: string, v2: string): number {
  // 先按'.'分割版本号
  const v1Parts = v1.split('.').map(Number)
  const v2Parts = v2.split('.').map(Number)

  // 找出最长的版本号长度
  const maxLength = Math.max(v1Parts.length, v2Parts.length)

  // 比较每一部分
  for (let i = 0; i < maxLength; i++) {
    // 如果某个版本号较短，则认为其后续版本号为0
    const v1Part = v1Parts[i] || 0
    const v2Part = v2Parts[i] || 0

    // 如果当前部分不相等，直接返回比较结果
    if (v1Part !== v2Part) {
      return v1Part - v2Part
    }
  }

  // 如果所有部分都相等，返回0
  return 0
}

/**
 * 获取当前扩展的id
 * @returns
 */
export const getExtensionId = () => chrome.runtime.id
