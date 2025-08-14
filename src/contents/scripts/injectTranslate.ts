/**
 * 翻译页面节点
 */
import { MessageType } from '@src/common/const'
import { chatLogo } from '@src/common/images'
import { blankNodeList, ELE_MIN_WIDTH, translateClassname } from '../const'

const { translateIcon, translationResult } = translateClassname

// 检查content script是否已注入
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === MessageType.CHECK_CONTENT_SCRIPT) {
    sendResponse({ injected: true })
  }
  return true
})

// 全局变量管理
let globalConversationID: string | null = null
let textCollectionQueue: Array<{
  icon: HTMLElement
  textContent: string
  id: string
  paragraph: HTMLElement
  htmlStructure?: Array<{
    type: 'text' | 'element'
    content: string
    tagName?: string
    attributes?: Record<string, string>
  }>
}> = []
let batchProcessTimer: NodeJS.Timeout | null = null
const BATCH_DELAY = 500 // 500ms延迟批量处理
const MIN_CHARS_FOR_BATCH = 1000 // 少于100字符时进行批量处理

// 创建 Intersection Observer 实例
const intersectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      // 只处理可视区的元素
      if (entry.isIntersecting) {
        processTextNodesInElement(entry.target as HTMLElement)
        // 一旦处理过，就不再观察这个元素
        intersectionObserver.unobserve(entry.target)
      }
    })
  },
  {
    root: null, // 相对于视口
    rootMargin: '100px', // 提前100px开始检测
    threshold: 0.2, // 元素有20%进入可视区就触发
  }
)

// 检查元素是否隐藏
function isHidden(node: Node): boolean {
  if (!(node instanceof Element)) return false

  const style = window.getComputedStyle(node)
  return (
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    style.opacity === '0' ||
    node.hasAttribute('hidden')
  )
}

// 处理单个元素中的文本节点
function processTextNodesInElement(element: HTMLElement) {
  if (blankNodeList.includes(element.tagName)) {
    return
  }
  if (element.classList.contains(translateIcon)) {
    return
  }
  // 避免处理翻译结果元素
  if (element.classList.contains(translationResult)) {
    return
  }
  // 避免处理已经有翻译结果的段落中的新增元素
  if (element.closest(`.${translationResult}`)) {
    return
  }

  // 隐藏的元素不翻译
  if (isHidden(element)) {
    return
  }

  // 存储段落及其文本节点的映射
  const paragraphMap = new Map<HTMLElement, Text[]>()

  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
    acceptNode: function (node) {
      // 过滤掉空白文本
      if (!node.textContent?.trim()) {
        return NodeFilter.FILTER_REJECT
      }
      return NodeFilter.FILTER_ACCEPT
    },
  })

  let node: Node | null
  while ((node = walker.nextNode())) {
    const textNode = node as Text
    const parentElement = textNode.parentElement

    if (!parentElement) {
      continue
    }

    // 检查是否在黑名单元素内
    const isBlankEle = blankNodeList.find((item) =>
      parentElement.closest(item.toLowerCase())
    )
    if (isBlankEle) {
      continue
    }

    // 避免处理翻译结果元素内的文本
    if (parentElement.closest(`.${translationResult}`)) {
      continue
    }

    // 避免处理翻译图标元素内的文本
    if (parentElement.closest(`.${translateIcon}`)) {
      continue
    }

    // 检查元素宽度是否小于最小宽度
    const clientWidth = parentElement.getBoundingClientRect().width // 获取父元素的宽度
    if (clientWidth <= ELE_MIN_WIDTH) {
      continue
    }

    // 找到最近的块级元素作为段落容器
    const paragraph = findNearestBlockElement(parentElement)
    if (!paragraph) {
      continue
    }

    // 将文本节点添加到对应的段落映射中
    if (!paragraphMap.has(paragraph)) {
      paragraphMap.set(paragraph, [])
    }
    paragraphMap.get(paragraph).push(textNode)
  }

  // 为每个段落添加翻译图标
  paragraphMap.forEach((textNodes, paragraph) => {
    // 检查段落是否已经有翻译图标或翻译结果
    if (
      !paragraph.querySelector(`.${translateIcon}`) &&
      !paragraph.querySelector(`.${translationResult}`)
    ) {
      addTranslateIcon(paragraph, textNodes)
    }
  })
}

// 查找最近的块级元素
function findNearestBlockElement(element: HTMLElement): HTMLElement | null {
  const blockElements = [
    'P',
    'DIV',
    'SECTION',
    'ARTICLE',
    'HEADER',
    'FOOTER',
    'H1',
    'H2',
    'H3',
    'H4',
    'H5',
    'H6',
    'UL',
    'OL',
    'LI',
    'BLOCKQUOTE',
    'SPAN',
    'A',
    'DT',
    'DD',
  ]

  let current = element
  while (current && current !== document.body) {
    if (blockElements.includes(current.tagName)) {
      return current
    }
    current = current.parentElement
  }
  return element
}

// 生成唯一ID
function generateUniqueId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2)
}

// 批量处理翻译
function processBatchTranslation() {
  if (textCollectionQueue.length === 0) return

  // 动态分组处理，确保每组字符数不超过100
  const groups = groupTextsByCharLimit(textCollectionQueue, MIN_CHARS_FOR_BATCH)

  groups.forEach((group) => {
    if (group.length > 1) {
      // 批量处理
      const batchTexts = group.map((item) => item.textContent)
      const batchQuery = batchTexts.join('###')
      const batchIds = group.map((item) => item.id)

      chrome.runtime.sendMessage(
        {
          type: MessageType.BATCH_TRANSLATE,
          data: {
            query: batchQuery,
            ids: batchIds,
            conversationID: globalConversationID,
          },
        },
        (response) => {
          if (response?.code === '0') {
            // 使用智能分割函数处理批量翻译结果
            // const results = splitBatchTranslationResult(response.result, group.length)
            const results = response.result.split('###')
            group.forEach((item, index) => {
              if (results[index]) {
                updateIconWithTranslation(
                  item.icon,
                  results[index],
                  item.paragraph,
                  item.htmlStructure
                )
              }
            })
          }
        }
      )
    } else {
      // 单独处理
      const item = group[0]
      chrome.runtime.sendMessage(
        {
          type: MessageType.SINGLE_TRANSLATE,
          data: {
            query: item.textContent,
            id: item.id,
            conversationID: globalConversationID,
          },
        },
        (response) => {
          if (response?.code === '0') {
            updateIconWithTranslation(
              item.icon,
              response.result,
              item.paragraph,
              item.htmlStructure
            )
          }
        }
      )
    }
  })

  // 清空队列
  textCollectionQueue = []
}

// 按字符数限制分组
function groupTextsByCharLimit(
  items: Array<{
    icon: HTMLElement
    textContent: string
    id: string
    paragraph: HTMLElement
    htmlStructure?: Array<{
      type: 'text' | 'element'
      content: string
      tagName?: string
      attributes?: Record<string, string>
    }>
  }>,
  maxChars: number
) {
  const groups: Array<
    Array<{
      icon: HTMLElement
      textContent: string
      id: string
      paragraph: HTMLElement
      htmlStructure?: Array<{
        type: 'text' | 'element'
        content: string
        tagName?: string
        attributes?: Record<string, string>
      }>
    }>
  > = []
  let currentGroup: Array<{
    icon: HTMLElement
    textContent: string
    id: string
    paragraph: HTMLElement
    htmlStructure?: Array<{
      type: 'text' | 'element'
      content: string
      tagName?: string
      attributes?: Record<string, string>
    }>
  }> = []
  let currentChars = 0

  items.forEach((item) => {
    const itemChars = item.textContent.length

    // 如果单个文本就超过限制，单独成组
    if (itemChars > maxChars) {
      if (currentGroup.length > 0) {
        groups.push(currentGroup)
        currentGroup = []
        currentChars = 0
      }
      groups.push([item])
      return
    }

    // 检查加入当前组是否会超过限制（包括分隔符的长度）
    const separatorChars = currentGroup.length > 0 ? 3 : 0 // ###的长度
    if (currentChars + separatorChars + itemChars <= maxChars) {
      currentGroup.push(item)
      currentChars += separatorChars + itemChars
    } else {
      // 当前组已满，开始新组
      if (currentGroup.length > 0) {
        groups.push(currentGroup)
      }
      currentGroup = [item]
      currentChars = itemChars
    }
  })

  // 添加最后一组
  if (currentGroup.length > 0) {
    groups.push(currentGroup)
  }

  return groups
}

// 清理翻译文本中的转义字符
function cleanTranslationText(text: string): string {
  return (
    text
      // 处理转义字符，按正确顺序处理
      .replace(/\\"/g, '"') // 转义双引号 \" → "
      .replace(/\\'/g, "'") // 转义单引号 \' → '
      .replace(/\\n/g, ' ') // 转义换行符 \n → 空格
      .replace(/\\t/g, ' ') // 转义制表符 \t → 空格
      .replace(/\\r/g, ' ') // 转义回车符 \r → 空格
      .replace(/\\\\/g, '\\') // 转义反斜杠 \\ → \
      .replace(/\n/g, ' ') // 实际换行符 → 空格
      .replace(/\t/g, ' ') // 实际制表符 → 空格
      .replace(/\r/g, ' ') // 实际回车符 → 空格
      .replace(/\s+/g, ' ') // 多个空白字符 → 单个空格
      .trim()
  )
}

// 重建HTML结构
function reconstructHtmlStructure(
  translatedText: string,
  htmlStructure: Array<{
    type: 'text' | 'element'
    content: string
    tagName?: string
    attributes?: Record<string, string>
  }>
): DocumentFragment {
  const fragment = document.createDocumentFragment()

  // 将翻译后的文本按空格分割
  const translatedWords = translatedText.split(/\s+/)
  let wordIndex = 0

  for (const item of htmlStructure) {
    if (item.type === 'text') {
      // 对于纯文本，计算应该占用多少个翻译后的词
      const originalWords = item.content.split(/\s+/)
      const wordsToTake = Math.min(
        originalWords.length,
        translatedWords.length - wordIndex
      )

      if (wordsToTake > 0) {
        const textNode = document.createTextNode(
          translatedWords.slice(wordIndex, wordIndex + wordsToTake).join(' ')
        )
        fragment.appendChild(textNode)
        wordIndex += wordsToTake
      }
    } else if (item.type === 'element' && item.tagName) {
      // 对于HTML元素，重建元素并填入翻译后的内容
      const element = document.createElement(item.tagName)

      // 恢复属性
      if (item.attributes) {
        Object.entries(item.attributes).forEach(([name, value]) => {
          element.setAttribute(name, value)
        })
      }

      // 计算这个元素应该占用多少个翻译后的词
      const originalWords = item.content.split(/\s+/)
      const wordsToTake = Math.min(
        originalWords.length,
        translatedWords.length - wordIndex
      )

      if (wordsToTake > 0) {
        element.textContent = translatedWords
          .slice(wordIndex, wordIndex + wordsToTake)
          .join(' ')
        wordIndex += wordsToTake
      }

      fragment.appendChild(element)
    }
  }

  // 如果还有剩余的翻译词汇，作为文本节点添加
  if (wordIndex < translatedWords.length) {
    const remainingText = translatedWords.slice(wordIndex).join(' ')
    if (remainingText.trim()) {
      fragment.appendChild(document.createTextNode(' ' + remainingText))
    }
  }

  return fragment
}

// 更新图标并创建翻译结果元素
function updateIconWithTranslation(
  icon: HTMLElement,
  translation: string,
  paragraph?: HTMLElement,
  htmlStructure?: Array<{
    type: 'text' | 'element'
    content: string
    tagName?: string
    attributes?: Record<string, string>
  }>
) {
  // 使用新的清理函数处理翻译结果
  console.log('翻译结果:', translation)
  const cleanTranslation = cleanTranslationText(translation)
  console.log('cleanTranslation处理后', cleanTranslation)

  // 获取原文内容进行比较
  let originalText = ''
  if (paragraph) {
    // 获取段落中的文本内容，排除已有的翻译结果
    const textNodes = Array.from(paragraph.childNodes)
      .filter(
        (node: HTMLElement) =>
          node.nodeType === Node.TEXT_NODE ||
          (node.nodeType === Node.ELEMENT_NODE &&
            !node.classList?.contains(translateIcon) &&
            !node.classList?.contains(translationResult))
      )
      .map((node) => node.textContent?.trim() || '')
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    originalText = textNodes
  }

  // 如果翻译结果和原文一致，则不创建新的翻译元素
  if (cleanTranslation === originalText) {
    // 直接隐藏图标，不添加翻译结果
    icon.style.display = 'none'
    return
  }

  // 隐藏加载图标
  icon.style.display = 'none'

  // 创建翻译结果元素
  const translationElement = document.createElement('div')
  translationElement.className = translationResult
  translationElement.style.cssText = `
    display: block;
    margin: 5px 0;
  `

  // 如果有HTML结构信息，重建结构化的翻译结果
  if (htmlStructure && htmlStructure.length > 0) {
    const reconstructedFragment = reconstructHtmlStructure(
      cleanTranslation,
      htmlStructure
    )
    translationElement.appendChild(reconstructedFragment)
  } else {
    // 否则使用纯文本
    translationElement.innerText = cleanTranslation
  }

  // 将翻译结果作为兄弟元素插入到段落中
  if (paragraph) {
    paragraph.appendChild(translationElement)
  } else {
    // 如果没有段落信息，插入到图标后面
    icon.parentNode?.insertBefore(translationElement, icon.nextSibling)
  }
}

// 添加文本到翻译队列
function addToTranslationQueue(
  icon: HTMLElement,
  textContent: string,
  paragraph: HTMLElement,
  htmlStructure?: Array<{
    type: 'text' | 'element'
    content: string
    tagName?: string
    attributes?: Record<string, string>
  }>
) {
  const id = generateUniqueId()
  textCollectionQueue.push({ icon, textContent, id, paragraph, htmlStructure })

  // 重置定时器
  if (batchProcessTimer) {
    clearTimeout(batchProcessTimer)
  }

  // 设置批量处理定时器
  batchProcessTimer = setTimeout(() => {
    processBatchTranslation()
  }, BATCH_DELAY)
}

async function handleTranslateTextContent(
  icon: HTMLElement,
  textContent: string,
  paragraph: HTMLElement,
  htmlStructure?: Array<{
    type: 'text' | 'element'
    content: string
    tagName?: string
    attributes?: Record<string, string>
  }>
) {
  // 添加到翻译队列
  addToTranslationQueue(icon, textContent, paragraph, htmlStructure)
}

// 提取段落的结构化内容（保留HTML结构信息）
function extractStructuredContent(paragraph: HTMLElement): {
  textContent: string
  htmlStructure: Array<{
    type: 'text' | 'element'
    content: string
    tagName?: string
    attributes?: Record<string, string>
  }>
} {
  const structure: Array<{
    type: 'text' | 'element'
    content: string
    tagName?: string
    attributes?: Record<string, string>
  }> = []

  const textParts: string[] = []

  function processNode(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.trim()
      if (text) {
        structure.push({
          type: 'text',
          content: text,
        })
        textParts.push(text)
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const element = node as HTMLElement

      // 跳过翻译相关的元素
      if (
        element.classList.contains(translateIcon) ||
        element.classList.contains(translationResult)
      ) {
        return
      }

      // 检查是否在黑名单中
      if (blankNodeList.includes(element.tagName)) {
        return
      }

      // 对于内联元素（如 a, strong, code, em 等），保留其结构
      const inlineElements = [
        'A',
        'STRONG',
        'B',
        'EM',
        'I',
        'CODE',
        'SPAN',
        'MARK',
        'U',
        'S',
        'SUB',
        'SUP',
      ]

      if (inlineElements.includes(element.tagName)) {
        // 获取元素的属性
        const attributes: Record<string, string> = {}
        for (let i = 0; i < element.attributes.length; i++) {
          const attr = element.attributes[i]
          attributes[attr.name] = attr.value
        }

        // 递归处理子节点，获取内部文本
        const childText = Array.from(element.childNodes)
          .map((child) => child.textContent?.trim() || '')
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim()

        if (childText) {
          structure.push({
            type: 'element',
            content: childText,
            tagName: element.tagName.toLowerCase(),
            attributes,
          })
          textParts.push(childText)
        }
      } else {
        // 对于其他元素，递归处理子节点
        Array.from(element.childNodes).forEach(processNode)
      }
    }
  }

  // 处理段落的所有子节点
  Array.from(paragraph.childNodes).forEach(processNode)

  return {
    textContent: textParts.join(' ').replace(/\s+/g, ' ').trim(),
    htmlStructure: structure,
  }
}

// 添加翻译图标
function addTranslateIcon(paragraph: HTMLElement, _textNodes?: Text[]) {
  const icon = document.createElement('span')
  icon.className = translateIcon
  icon.style.cssText = `
    display: inline-block;
    width: 16px;
    height: 16px;
    margin-left: 4px;
    background-image: url(${chatLogo});
    background-size: contain;
    background-repeat: no-repeat;
    vertical-align: middle;
  `

  // 提取结构化内容
  const structuredContent = extractStructuredContent(paragraph)

  // 将图标插入到段落末尾
  paragraph.appendChild(icon)

  // 处理翻译，传递结构化内容
  handleTranslateTextContent(
    icon,
    structuredContent.textContent,
    paragraph,
    structuredContent.htmlStructure
  )
}

function observerChildElement(element: HTMLElement) {
  const blockElements = element.querySelectorAll('*')
  blockElements.forEach((el) => {
    intersectionObserver.observe(el)
  })
}

// 监听来自sidepanel侧边栏的消息
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === MessageType.START_TRANSLATE) {
    // 首先创建会话
    chrome.runtime.sendMessage(
      { type: MessageType.CREATE_CONVERSATION },
      (response) => {
        if (response?.code === '0' && response.conversationID) {
          globalConversationID = response.conversationID
          console.log('会话创建成功:', globalConversationID)

          // 处理当前页面所有可见元素
          observerChildElement(document.body)
          handleMutationObserver()
        } else {
          console.error('会话创建失败')
        }
      }
    )
  }
})

function handleMutationObserver() {
  // 监听DOM变化，处理新添加的节点内容
  const mutationObserver = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const element = node as HTMLElement

          // 避免处理翻译相关的元素
          if (
            element.classList.contains(translateIcon) ||
            element.classList.contains(translationResult)
          ) {
            return
          }

          // 避免处理翻译元素的子元素
          if (
            element.closest(`.${translateIcon}`) ||
            element.closest(`.${translationResult}`)
          ) {
            return
          }

          // 对新添加的元素进行观察
          intersectionObserver.observe(element)
          // 处理新添加元素中的所有子元素
          observerChildElement(element)
        }
      })
    })
  })

  mutationObserver.observe(document.body, {
    childList: true,
    subtree: true,
  })
}
