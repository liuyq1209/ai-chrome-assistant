/**
 * 翻译页面节点
 */
import { MessageType } from '@src/common/const'
import { loadingIcon, blankNodeList, ELE_MIN_WIDTH } from '../const'

// 全局变量管理
let globalConversationID: string | null = null
let textCollectionQueue: Array<{
  icon: HTMLElement
  textContent: string
  id: string
}> = []
let batchProcessTimer: NodeJS.Timeout | null = null
const BATCH_DELAY = 500 // 500ms延迟批量处理
const MIN_CHARS_FOR_BATCH = 100 // 少于100字符时进行批量处理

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

// 处理单个元素中的文本节点
function processTextNodesInElement(element: HTMLElement) {
  if (blankNodeList.includes(element.tagName)) {
    return
  }
  if (element.classList.contains('translate-icon')) {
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

  let node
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
    if (!paragraph.querySelector('.translate-icon')) {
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
    'A'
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
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

// 批量处理翻译
function processBatchTranslation() {
  if (textCollectionQueue.length === 0) return

  // 动态分组处理，确保每组字符数不超过100
  const groups = groupTextsByCharLimit(textCollectionQueue, MIN_CHARS_FOR_BATCH)
  
  groups.forEach(group => {
    if (group.length > 1) {
      // 批量处理
      const batchTexts = group.map(item => item.textContent)
      const batchQuery = batchTexts.join('###')
      const batchIds = group.map(item => item.id)
      
      chrome.runtime.sendMessage(
        {
          type: 'BATCH_TRANSLATE',
          data: {
            query: batchQuery,
            ids: batchIds,
            conversationID: globalConversationID
          }
        },
        (response) => {
          if (response?.code === '0') {
            const results = response.result.split('###')
            group.forEach((item, index) => {
              if (results[index]) {
                updateIconWithTranslation(item.icon, results[index].trim())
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
          type: 'SINGLE_TRANSLATE',
          data: {
            query: item.textContent,
            id: item.id,
            conversationID: globalConversationID
          }
        },
        (response) => {
          if (response?.code === '0') {
            updateIconWithTranslation(item.icon, response.result)
          }
        }
      )
    }
  })
  
  // 清空队列
  textCollectionQueue = []
}

// 按字符数限制分组
function groupTextsByCharLimit(items: Array<{icon: HTMLElement, textContent: string, id: string}>, maxChars: number) {
  const groups: Array<Array<{icon: HTMLElement, textContent: string, id: string}>> = []
  let currentGroup: Array<{icon: HTMLElement, textContent: string, id: string}> = []
  let currentChars = 0
  
  items.forEach(item => {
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

// 更新图标显示翻译结果
function updateIconWithTranslation(icon: HTMLElement, translation: string) {
  icon.style.cssText = `
    display: block;
    width: auto;
    height: auto;
    margin-left: 4px;
    background-image: none;
  `
  icon.innerText = translation
}

// 添加文本到翻译队列
function addToTranslationQueue(icon: HTMLElement, textContent: string) {
  const id = generateUniqueId()
  textCollectionQueue.push({ icon, textContent, id })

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
  textContent: string
) {
  // 添加到翻译队列
  addToTranslationQueue(icon, textContent)
}

// 添加翻译图标
function addTranslateIcon(paragraph: HTMLElement, textNodes: Text[]) {
  const icon = document.createElement('span')
  icon.className = 'translate-icon'
  icon.style.cssText = `
    display: inline-block;
    width: 16px;
    height: 16px;
    margin-left: 4px;
    background-image: url(${loadingIcon});
    background-size: contain;
    background-repeat: no-repeat;
    vertical-align: middle;
  `

  // 文本内容
  const textContent = textNodes
    .map((node) => node.textContent.trim())
    .join('\n')

  // 将图标插入到段落末尾
  paragraph.appendChild(icon)

  // 处理翻译
  handleTranslateTextContent(icon, textContent)
}

function observerChildElement(element: HTMLElement) {
  const blockElements = element.querySelectorAll('*')
  blockElements.forEach((el) => {
    intersectionObserver.observe(el)
  })
}

// 监听来自sidepanel侧边栏的消息
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === MessageType.START_TRANSLATE.value) {
    // 首先创建会话
    chrome.runtime.sendMessage(
      { type: 'CREATE_CONVERSATION' },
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
