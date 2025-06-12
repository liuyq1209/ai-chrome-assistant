/**
 * 翻译页面节点
 */
import { MessageType } from '@src/common/const'
import { loadingIcon, blankNodeList, ELE_MIN_WIDTH } from '../const'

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

async function handleTranslateTextContent(
  icon: HTMLElement,
  textContent: string
) {
  // 在content script中
  chrome.runtime.sendMessage(
    { type: 'YOUR_MESSAGE_TYPE', data: textContent },
    (response) => {
      console.log('---------sendMessage-1------------')
      console.log(response)
      if (response?.code === '0') {
        icon.style.cssText = `
        display: block;
        width: auto;
        height: auto;
        margin-left: 4px;
        background-image: none;
      `
        icon.innerText = `${response.result}`
        console.log('---------sendMessage--2-----------')
        console.log(response)
      }
    }
  )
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
    // 处理当前页面所有可见元素
    observerChildElement(document.body)
    handleMutationObserver()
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
