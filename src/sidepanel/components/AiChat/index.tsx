import '@ht/chatui/dist/index.css'

import React, { useRef, Suspense, useEffect, useState } from 'react'
import { Select, Button } from 'antd'
import { LeftOutlined } from '@ant-design/icons'
import { init, log } from '@ht/xlog'
import { isPrd, userStorage } from '@src/common/utils'
import { message } from 'antd/es'
import GuidePage from './GuidePage'
import FooterVersion from './FooterVersion'
import Loading from './Loading'
import ChatUI from '@ht/chatui'
import { EFloatButtonActionType } from '@src/common/const'
import { getAllActions } from '@src/common/actions'
import { createComposerConfig, createConfig, defaultConfig } from '../../../config/aiChatConfig'
import { handleSummaryCurrentPage } from './utils'
import './style.less'
import { SettingIcon, ImgIcon } from '@src/common/Icons'
import { getUserId, selectUserKills } from '@src/common/utils/userConfigApi'
import { getAppKeyApiUrl, getAppConfigApiUrl, getSaveExperienceApiUrl, getExperienceListApiUrl, getUpdateConversationApiUrl } from '@src/common/utils/baseUrl'
import images from '@/src/common/skillIcon/icon'
import AgentSelect, { WEB_ASSISTANT_VALUE } from '@src/contents/components/AgentSelect'
import XZLParamExtractionComponent from './XZLParamExtractionComponent'
import { chatLogo, star } from '@src/common/images'
import { fontStyle } from 'html2canvas/dist/types/css/property-descriptors/font-style'


/** getAppKey 接口响应结构 */
interface GetAppKeyResponse {
  code: string
  systemId?: string
  msg?: string | null
  resultData?: {
    apiKeyList?: string[]
    userId?: string
  }
}

/**
 * 获取 appKey，成功返回 apiKeyList[0]，失败返回 null（聊天接口不携带 appKey 参数）
 */
const getAppKey = async (agentId: string, userId: string): Promise<string | null> => {
  try {
    const response = await fetch(getAppKeyApiUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-LKGW-USERID': userId,
      },
      body: JSON.stringify({
        appId: agentId,
        userId,
      }),
    })

    if (!response.ok) {
      console.warn('获取appKey失败，HTTP状态码:', response.status)
      return null
    }

    const data: GetAppKeyResponse = await response.json()
    if (data.code !== '0' || !data.resultData?.apiKeyList?.length) {
      console.warn('获取appKey失败，接口返回非成功:', data.code, data.msg)
      return null
    }
    return data.resultData.apiKeyList[0]
  } catch (error) {
    console.error('获取appKey失败:', error)
    return null
  }
}

/**
 * 获取智能体配置，成功返回配置数据，失败返回 null
 */
const getAppConfig = async (appKey: string, userId: string): Promise<any> => {
  try {
    const response = await fetch(getAppConfigApiUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Apikey': appKey,
      },
      body: JSON.stringify({
        userId,
      }),
    })

    if (!response.ok) {
      console.warn('获取智能体配置失败，HTTP状态码:', response.status)
      return null
    }

    const data = await response.json()
    return data ?? null
  } catch (error) {
    console.error('获取智能体配置失败:', error)
    return null
  }
}

export default () => {
  const chatUiRef = useRef(null)
  const [messageApi, contextHolder] = message.useMessage()
  const actions = getAllActions()
  const [config, setConfig] = useState(defaultConfig)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [getUserInfoState, setGetUserInfoState] = useState('loading')
  const [configSkills, setConfigSkills] = useState(createComposerConfig({ messageApi, chatUiRef }))
  const [chatKey, setChatKey] = useState(0)
  const [xzlParamData, setXZLParamData] = useState<any>(null)
  const [showXZLComponent, setShowXZLComponent] = useState(false)
  const [storedAgents, setStoredAgents] = useState<Array<any>>([])
  const [isAgentMode, setIsAgentMode] = useState(false)
  const [currentAgent, setCurrentAgent] = useState<any>(null)
  const [variableConfigs, setVariableConfigs] = useState<any>(null)
  const [welcomeConfig, setWelcomeConfig] = useState<any>(null)

  // cache original composer settings so we can restore on exit
  const originalSkillsRef = useRef<any[] | null>(null)
  const originalExtraSettingSlotRef = useRef<any | null>(null)
  const originalShowInternetSearchRef = useRef<any | null>(null)
  const originalQuoteOperationsRef = useRef<any | null>(null)
  const originalRequestTransferRef = useRef<any | null>(null)

  // 存储当前智能体的appKey
  const currentAgentAppKeyRef = useRef<string | null>(null)

  // 存储当前智能体的配置
  const currentAgentConfigRef = useRef<any>(null)

  // 用于在 ADD_AGENT 消息中调用最新的 enterAgentMode（避免 useEffect 闭包陈旧）
  const enterAgentModeRef = useRef<(agent: any, options?: { remountChatUI?: boolean }) => Promise<void>>(null!)
  // 历史会话在 ChatUI 重挂载期间的暂存选择
  const pendingHistoryConversationRef = useRef<{ item: any, fallback?: any } | null>(null)

  const HIDDEN_QUOTE_OPERATION_KEYS_IN_AGENT_MODE = ['image', 'file', 'excel', 'word', 'ppt', 'pdf']

  const removeAgentModeQuoteOperations = (quoteOperations: any) => {
    if (!quoteOperations || typeof quoteOperations !== 'object') {
      return quoteOperations
    }

    const next = { ...quoteOperations }
    HIDDEN_QUOTE_OPERATION_KEYS_IN_AGENT_MODE.forEach((key) => {
      if (key in next) {
        delete next[key]
      }
    })
    return next
  }

  const serializeAgent = (a: any) => {
    return {
      label: a.label,
      agentId: a.agentId,
      skillId: a.skillId,
      fileId: a.fileId,
      showUpload: a.showUpload,
      question: a.question,
    }
  }

  const normalizeOpenMessages = (raw: any) => {
    if (!raw) return null
    if (Array.isArray(raw)) {
      const normalized = raw
        .map((item) => {
          if (!item) return null
          if (typeof item === 'string') {
            return { type: 'list', content: item }
          }
          if (typeof item === 'object') {
            const content = item.content ?? item.Content
            if (!content || typeof content !== 'string') return null
            return { type: item.type || item.Type || 'text', content }
          }
          return null
        })
        .filter(Boolean)
      return normalized.length ? normalized : null
    }
    if (typeof raw === 'string') {
      return [{ type: 'text', content: raw }]
    }
    if (typeof raw === 'object') {
      const content = raw.content ?? raw.Content
      if (content && typeof content === 'string') {
        return [{ type: raw.type || raw.Type || 'text', content }]
      }
    }
    return null
  }

  // 保存单个agent到远端
  const saveSingleAgent = async (agent: any) => {
    try {
      const userId = await getUserId()
      if (!userId) {
        console.warn('[AiChat] 无法获取用户工号，保存失败')
        return false
      }

      const serializedAgent = serializeAgent(agent)

      const requestBody = {
        appid: agent.agentId,
        userid: userId,
        name: agent.name || agent.label || serializedAgent.label || null,
        image: agent.image,
        top: 0
      }

      const response = await fetch(getSaveExperienceApiUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        console.warn('[AiChat] 保存智能体失败，HTTP状态码:', response.status)
        return false
      }

      const data = await response.json()
      if (data.code === '0') {
        console.log('[AiChat] 保存智能体成功:', data.resultData)
        return true
      } else {
        console.warn('[AiChat] 保存智能体失败，业务错误:', data.msg)
        return false
      }
    } catch (e) {
      console.warn('[AiChat] saveSingleAgent failed', e)
      return false
    }
  }



  const loadAgents = async () => {
    try {
      const userId = await getUserId()
      if (!userId) {
        console.warn('[AiChat] 无法获取用户工号，无法加载智能体列表')
        return []
      }

      const response = await fetch(getExperienceListApiUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ userId }),
      })

      if (!response.ok) {
        console.warn('[AiChat] 获取智能体列表失败，HTTP状态码:', response.status)
        return []
      }

      const data = await response.json()

      if (data.code !== '0') {
        console.warn('[AiChat] 获取智能体列表失败，业务错误:', data.msg)
        return []
      }

      // 处理返回的数据：合并置顶列表和非置顶列表
      const { topExperienceList = [], experienceList = [] } = data.resultData || {}
      const allExperiences = [...topExperienceList, ...experienceList]

      // 将接口返回的数据转换为组件所需的格式
      const list = allExperiences.map((exp: any) => {
        return {
          key: 'customize',
          disabled: false,
          icon: exp.image ? <ImgIcon src={exp.image} /> : null,
          label: exp.name,
          question: exp.name || '',
          agentId: exp.appId,
          skillId: exp.id?.toString(),
          fileId: null, // 接口没有提供fileId信息
          showUpload: false, // 默认不显示上传
          onClick: () => {
            console.log('clicked experience agent', exp)
          },
        }
      }).filter(Boolean)

      return list
    } catch (e) {
      console.warn('[AiChat] loadAgents failed', e)
      return []
    }
  }

  // 初始化日志
  const initLog = async () => {
    const userId = await getUserId()
    init({
      uuid: userId,
      from: 'HtscAiExtension',
      types: ['fetch', 'unhandledrejection', 'windowError'],
      myTrackConfig: {
        // 项目信息配置，数据是上报到数智中台，需要去数智中台申请一个项目（product_id和product_name）
        product_id: '366',
        product_name: 'Web开发平台',
        channel_env: isPrd ? 'prd_outer' : 'prd_outer_test', // 上报环境
      },
    })
  }

  const reportSidePanelPv = () => {
    log({
      id: 'page',
      page_id: 'WEB_ASSISTANT_SIDEPANEL',
      page_title: '浏览器助手-侧边栏-打开',
      btn_id: "side_panel_open",
      btn_title: {
        btn_title: '打开侧边栏面板',
      }
    })
  }

  //获取用户自定义技能
  const fetchData = async (userId: string) => {
    try {
      const response = await selectUserKills({ createUserId: userId })
      if (
        !response ||
        typeof response !== 'object' ||
        'code' in response === false
      ) {
        throw new Error('无效的API响应')
      }

      if (response.code !== '0') {
        throw new Error(response.msg || '获取配置失败')
      }
      const config = response.resultData || []
      if (config.length > 0) {
        console.log('自定义技能', config);

        const data = config
          .filter((item) => item.isConfig === 1)
          .map((item, index) => ({
            key: 'customize',
            disabled: false,
            icon: <ImgIcon src={images[item.fileId]} />,
            label: item.name,
            question: item.name,
            agentId: item.agentId,
            skillId: item.id,
            showUpload: item.allowUploadFile,
            onClick: () => {
              console.log('111');
            },
          }))
        return data
      }
    } catch (error) {
      return []
    } finally {
    }
  }

  useEffect(() => {
    const initializeComponent = async () => {
      // 获取当前活动标签页信息，设置初始showXZLComponent状态
      try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (activeTab && activeTab.url) {
          const urlObj = new URL(activeTab.url);
          if (urlObj.hash.startsWith('#/dialogue-analysis/')) {
            setShowXZLComponent(true);
          }
        }
      } catch (error) {
        console.debug('Failed to get active tab info for initial XZL component state:', error);
      }

      reportSidePanelPv()
      const userId = await getUserId()
      if (userId) {
        setConfig(createConfig(userId))
        setGetUserInfoState('successed')
        await initLog()
        const data = await fetchData(userId) || []
        setConfigSkills((prev) => {
          const newSkill = [...(prev.skill || []), ...data]
          return {
            ...prev,
            skill: newSkill,
          }
        })
        // 需要更新key值重新渲染chatui
        setChatKey(chatKey + 1)
      } else {
        setGetUserInfoState('failed')
      }
    }
    initializeComponent()
  }, [])

  // load persisted storedAgents from localStorage on mount
  useEffect(() => {
    // use loadAgents abstraction
    loadAgents().then((list) => {
      if (Array.isArray(list) && list.length > 0) setStoredAgents(list)
    }).catch((e) => {
      console.warn('[AiChat] loadAgents error', e)
    })
  }, [])


  useEffect(() => {
    // 监听来自背景脚本的消息
    const messageListener = (message: any) => {
      console.log('Sidepanel received message:', message);

      // 处理悬浮球消息
      if (message.type === EFloatButtonActionType.Summary) {
        handleSummaryCurrentPage(messageApi, chatUiRef)
      }
      // 处理继续问消息
      else if (message.type === 'CONTINUE_ASK_TO_SIDEBAR' && message.question) {
        console.log('Received continue ask:', {
          question: message.question,
          originalText: message.originalText,
          originalAction: message.originalAction,
          conversationId: message.conversationId
        });

        // 直接发送继续问的问题到聊天
        if (chatUiRef.current?.chatContext?.onSend) {
          console.log('chatUiRef.current?.chatContext', chatUiRef.current?.chatContext);

          chatUiRef.current.chatContext.selectHistoryConversation({
            conversationId: message.conversationId
          }, true)
          chatUiRef.current.chatContext.onSend('text', message.question, {
            conversationId: message.conversationId,
          });
        }
        messageApi.info('收到继续问请求');
      }
      // 处理新涨乐参数提取结果
      else if (message.type === 'XZL_PARAM_EXTRACTION_RESULT_TO_SIDEPANEL') {
        console.log('收到新涨乐参数提取结果:', message.data);
        setXZLParamData(message.data);
        // messageApi.success('参数提取完成，结果已显示在页面顶部');
      }
      // 处理显示XZL组件的请求
      else if (message.type === 'SHOW_XZL_COMPONENT') {
        console.log('收到显示XZL组件的请求:', message.showXZLComponent);
        setShowXZLComponent(message.showXZLComponent);
      }
      // 处理新增 agent 的事件，更新 composer 的 skills 列表
      else if (message.type === 'ADD_AGENT') {
        console.log('收到新增 agent 的事件:', message, new Date().getTime());

        const agent = message.data
        if (agent) {

          try {
            const newAgent = {
              key: 'customize',
              disabled: false,
              icon: <ImgIcon src={images[agent.fileId]} />,
              label: agent.name || agent.label || '新技能',
              question: agent.name || agent.label || '',
              agentId: agent.agentId || agent.agent_id,
              skillId: agent.id || agent.skillId,
              image: agent.avatar,
              showUpload: agent.allowUploadFile || agent.showUpload || false,
              onClick: () => {
                // 保持占位，实际行为可根据需要扩展
                console.log('clicked new agent', agent)
              },
            }

            // 先更新本地store；收到立即体验后无论是否已存在都会进入该智能体模式
            setStoredAgents((prev) => {
              const list = prev || []
              const exists = list.some((a) => {
                try {
                  if (a && newAgent) {
                    if (a.agentId && newAgent.agentId) return a.agentId === newAgent.agentId
                    if (a.skillId && newAgent.skillId) return a.skillId === newAgent.skillId
                    return a.label === newAgent.label
                  }
                } catch (e) {
                  return false
                }
                return false
              })
              console.log('exists', exists);

              if (exists) {
                // 已存在也直接进入该智能体模式
                setTimeout(() => {
                  enterAgentModeRef.current?.(newAgent)
                }, 0)
                return list
              }
              const next = [newAgent, ...list]
              messageApi.success('已添加技能到侧边栏')
              setTimeout(() => {
                enterAgentModeRef.current?.(newAgent)
              }, 0)
              return next
            })

            // 再异步更新远端存储
            saveSingleAgent(newAgent).then((success) => {
              if (!success) {
                console.warn('[AiChat] 远端保存失败')
                messageApi.warning('技能已添加到本地，云端保存失败')
              } else {
                console.log('[AiChat] 远端保存成功')
              }
            }).catch((e) => {
              console.warn('[AiChat] 远端保存异常', e)
              messageApi.warning('技能已添加到本地，云端保存异常')
            })
          } catch (err) {
            console.error('处理 ADD_AGENT 时出错', err)
            messageApi.error('添加技能失败')
          }
        }
        chrome.storage.local.remove('hiagent_pending_add_agent').catch(() => { });
      }
    };

    chrome.runtime.onMessage.addListener(messageListener);

    // 仅 ADD_AGENT：侧栏从关闭被打开时 listener 尚未注册会丢消息，挂载后从 storage 读一次
    chrome.storage.local.get('hiagent_pending_add_agent').then((result) => {
      const stored = result['hiagent_pending_add_agent'];
      if (!stored) return;
      const agent = stored.agent || stored.payload || stored.data;
      if (!agent) return;
      console.log('Sidepanel 挂载时读取到待处理 ADD_AGENT', agent);
      try {
        const newAgent = {
          key: 'customize',
          disabled: false,
          icon: <ImgIcon src={images[agent.fileId]} />,
          label: agent.name || agent.label || '新技能',
          question: agent.name || agent.label || '',
          agentId: agent.agentId || agent.agent_id,
          skillId: agent.id || agent.skillId,
          fileId: agent.fileId,
          showUpload: agent.allowUploadFile || agent.showUpload || false,
          onClick: () => {
            console.log('clicked new agent', agent);
          },
        };
        setStoredAgents((prev) => {
          const list = prev || [];
          const exists = list.some((a) => {
            try {
              if (a && newAgent) {
                if (a.agentId && newAgent.agentId) return a.agentId === newAgent.agentId;
                if (a.skillId && newAgent.skillId) return a.skillId === newAgent.skillId;
                return a.label === newAgent.label;
              }
            } catch (e) {
              return false;
            }
            return false;
          });
          if (exists) {
            setTimeout(() => enterAgentModeRef.current?.(newAgent), 0);
            return list;
          }
          messageApi.success('已添加技能到侧边栏');
          setTimeout(() => enterAgentModeRef.current?.(newAgent), 0);
          return [newAgent, ...list];
        });
        saveSingleAgent(newAgent).then((success) => {
          if (!success) {
            console.warn('[AiChat] 远端保存失败');
            messageApi.warning('技能已添加到本地，云端保存失败');
          } else {
            console.log('[AiChat] 远端保存成功');
          }
        }).catch((e) => {
          console.warn('[AiChat] 远端保存异常', e);
          messageApi.warning('技能已添加到本地，云端保存异常');
        });
      } catch (err) {
        console.error('处理 ADD_AGENT 时出错', err);
        messageApi.error('添加技能失败');
      }
      chrome.storage.local.remove('hiagent_pending_add_agent').catch(() => { });
    }).catch(() => { });

    return () => {
      chrome.runtime.onMessage.removeListener(messageListener);
    };
  }, [messageApi]);


  type TRenderWelcomeReturnType = React.ReactNode

  const onReportLog = (params: any) => {
    const { id, page_id, page_title, btn_id, btn_title } = params
    const agentName = currentAgent?.name || currentAgent?.label || currentAgent?.question
    const shouldAppendAgentName =
      isAgentMode &&
      !!agentName

    if (id) {
      log({
        id,
        page_id,
        page_title,
        btn_id,
        btn_title: {
          ...(btn_title && typeof btn_title === 'object' ? btn_title : {}),
          ...(shouldAppendAgentName ? { agent_name: agentName } : {}),
        },
      })
    }
  }
  // 打开配置页面
  const handleSettingsClick = async () => {
    try {
      // 在新标签页中打开配置页面
      // 使用与upgrade页面相同的路径格式
      const settingsUrl = `chrome-extension://${chrome.runtime.id}/tabs/settings.html`

      console.log('Opening settings URL:', settingsUrl)
      await chrome.tabs.create({
        url: settingsUrl,
      })
    } catch (error) {
      console.error('Failed to open settings page:', error)
      // 如果打开新标签页失败，则显示错误信息
      console.error('Settings page navigation failed')
    }
  }

  // Enter agent driven mode
  const enterAgentMode = async (agent: any, options?: { remountChatUI?: boolean }) => {
    try {
      // cache original values if not already cached
      if (!originalSkillsRef.current) {
        originalSkillsRef.current = configSkills?.skill ? [...configSkills.skill] : []
      }
      if (!originalExtraSettingSlotRef.current) {
        originalExtraSettingSlotRef.current = configSkills?.extraSettingSlot
      }
      if (!originalShowInternetSearchRef.current) {
        originalShowInternetSearchRef.current = configSkills?.showInternetSearch
      }
      if (!originalQuoteOperationsRef.current) {
        originalQuoteOperationsRef.current = configSkills?.quoteOperations || null
      }

      let agentApiKey = ''
      setWelcomeConfig(null)

      setConfigSkills((prev) => ({
        ...prev,
        extraSettingSlot: <div>
          <img src={star} alt="star" style={{ width: 16, height: 16, flexShrink: 0 }} />
          <i style={{ marginLeft: 6, fontStyle: 'italic' }}>智能体驱动模式</i></div>,
        // hide skill list (but keep original cached)
        skill: [],
        // hide internet search button in agent mode
        showInternetSearch: false,
        // remove quick quote tags for file/image content in agent mode
        quoteOperations: removeAgentModeQuoteOperations(prev?.quoteOperations),
      }))

      // 根据智能体配置更新显示字段
      const updateConfigByAgentConfig = (agentConfig: any) => {
        try {
          console.log('[AiChat] 开始根据智能体配置更新显示:', agentConfig)

          // 更新 VariableConfigs
          if (agentConfig?.VariableConfigs) {
            setVariableConfigs(agentConfig.VariableConfigs)
            console.log('[AiChat] 更新 VariableConfigs:', agentConfig.VariableConfigs)
          } else {
            setVariableConfigs(null)
          }

          const openMessages = normalizeOpenMessages(
            agentConfig?.OpenMessage ?? agentConfig?.openMessages ?? agentConfig?.openMessage
          )
          const openQueryMessages = normalizeOpenMessages(
            agentConfig?.OpenQuery ?? agentConfig?.openQuery ?? agentConfig?.openQueries
          )
          const mergedOpenMessages =
            openMessages || openQueryMessages
              ? [...(openMessages ?? []), ...(openQueryMessages ?? [])]
              : null
          if (mergedOpenMessages) {
            setWelcomeConfig({ openMessages: mergedOpenMessages })
            console.log('[AiChat] 智能体开场白/引导问题:', mergedOpenMessages)
          } else {
            setWelcomeConfig(null)
          }

          // 根据配置更新 composer 配置
          setConfigSkills((prev) => {
            const updated: any = { ...prev }

            // 根据 UploadConfig 更新上传配置
            if (agentConfig?.UploadConfig) {
              const uploadEnabled = agentConfig.UploadConfig.Enabled
              if (typeof uploadEnabled !== 'undefined') {
                updated.showUpload = uploadEnabled
                console.log('[AiChat] 更新 showUpload:', uploadEnabled)
              }
            }

            // 如果配置中有 showInternetSearch 字段，则更新
            if (typeof agentConfig?.showInternetSearch !== 'undefined') {
              updated.showInternetSearch = agentConfig.showInternetSearch
              console.log('[AiChat] 更新 showInternetSearch:', agentConfig.showInternetSearch)
            }

            return updated
          })

          console.log('[AiChat] 智能体配置更新完成')
        } catch (error) {
          console.error('[AiChat] 更新智能体配置失败:', error)
        }
      }

      // 获取当前智能体的 appKey 和配置，失败则不向聊天接口注入 appKey 参数
      const fetchAppKeyAndSetup = async () => {
        try {
          const userId = await getUserId()
          if (!userId) {
            messageApi.error('无法获取用户信息，请重新登录')
            return
          }

          // 获取 appKey
          const appKey = await getAppKey(agent.agentId || agent.skillId, userId)
          currentAgentAppKeyRef.current = appKey

          if (appKey) {
            console.log('成功获取appKey:', appKey)
            agentApiKey = appKey

            // 获取智能体配置
            const agentConfig = await getAppConfig(appKey, userId)
            currentAgentConfigRef.current = agentConfig

            if (agentConfig) {
              console.log('成功获取智能体配置:', agentConfig)
              // 根据配置更新显示字段
              updateConfigByAgentConfig(agentConfig)
            } else {
              console.warn('获取智能体配置失败，使用默认配置')
            }
          } else {
            setVariableConfigs(null)
            messageApi.error('获取API密钥失败，请稍后重试')
          }
        } catch (error) {
          console.error('获取appKey流程异常:', error)
          messageApi.error('获取API密钥失败，请稍后重试')
          currentAgentAppKeyRef.current = null
          currentAgentConfigRef.current = null
        }
      }

      // 异步获取appKey和配置
      await fetchAppKeyAndSetup();

      // wrap config.requests.send.requestTransfer to inject agent info
      try {
        if (!originalRequestTransferRef.current && config && config.requests && config.requests.send) {
          // @ts-ignore - requestTransfer exists but may not be in type definition
          originalRequestTransferRef.current = config.requests.send.requestTransfer
        }
        setConfig((prev: any) => {
          const prevSend = prev?.requests?.send || {}
          const prevInit = prev?.requests?.init || {}
          const orig = originalRequestTransferRef.current
          const wrapped = async (params: any) => {
            let enhanced = params
            try {
              if (typeof orig === 'function') {
                enhanced = await orig(params)
              }
            } catch (e) {
              // fallback to original params
              enhanced = params
            }

            // 添加智能体相关信息和appKey
            const result = {
              ...enhanced,
              agentId: agent?.agentId || agent?.skillId,
              agentType: 'hiAgent',
            }

            // 若有 appKey（获取成功）才注入，失败则不携带该参数
            if (currentAgentAppKeyRef.current) {
              result.appKey = currentAgentAppKeyRef.current
            }

            return result
          }
          return {
            ...prev,
            requests: {
              ...prev.requests,
              appKey: agentApiKey,
              init: {
                ...prevInit,
                requestTransfer: wrapped,
              },
              send: {
                ...prevSend,
                needUpdateConversation: true,
                updateConversationUrl: getUpdateConversationApiUrl(),
                requestTransfer: wrapped,
              }
            }
          }
        })
      } catch (e) {
        console.warn('[AiChat] failed to wrap requestTransfer', e)
      }
      setCurrentAgent(agent)
      setIsAgentMode(true)
      if (options?.remountChatUI !== false) {
        setChatKey((k) => k + 1)
      }
    } catch (e) {
      console.error('enterAgentMode error', e)
    }
  }
  enterAgentModeRef.current = enterAgentMode

  // Exit agent driven mode and restore original composer settings
  const exitAgentMode = (options?: { remountChatUI?: boolean }) => {
    try {
      setConfigSkills((prev) => ({
        ...prev,
        extraSettingSlot: originalExtraSettingSlotRef.current || prev.extraSettingSlot,
        skill: originalSkillsRef.current ? [...originalSkillsRef.current] : (prev.skill || []),
        showInternetSearch: typeof originalShowInternetSearchRef.current !== 'undefined' ? originalShowInternetSearchRef.current : prev.showInternetSearch,
        quoteOperations: originalQuoteOperationsRef.current || prev.quoteOperations,
      }))
      // restore original requestTransfer if we wrapped it
      try {
        if (originalRequestTransferRef.current) {
          const orig = originalRequestTransferRef.current
          setConfig((prev) => ({
            ...prev,
            requests: {
              ...prev.requests,
              send: {
                ...prev.requests.send,
                requestTransfer: orig,
                needUpdateConversation: false,
                updateConversationUrl: '', // 用空字符串而非 null，避免 chatui 内 getUrl 对 null 调用 startsWith 报错
              }
            }
          }))
          originalRequestTransferRef.current = null
        }
      } catch (e) {
        console.warn('[AiChat] failed to restore requestTransfer', e)
      }
      // 退出智能体模式时清空appKey和配置
      currentAgentAppKeyRef.current = null;
      currentAgentConfigRef.current = null;
      setVariableConfigs(null);
      setWelcomeConfig(null)
      setCurrentAgent(null)
      setIsAgentMode(false)
      if (options?.remountChatUI !== false) {
        setChatKey((k) => k + 1)
      }
    } catch (e) {
      console.error('exitAgentMode error', e)
    }
  }

  const trySelectHistoryConversation = (conversationItem: any, fallback?: any) => {
    try {
      const selectByContext = chatUiRef.current?.chatContext?.selectHistoryConversation
      if (typeof selectByContext === 'function') {
        selectByContext(conversationItem)
        return true
      }
    } catch (e) {
      console.warn('[AiChat] selectHistoryConversation by context failed', e)
    }

    try {
      if (typeof fallback === 'function') {
        fallback(conversationItem)
        return true
      }
    } catch (e) {
      console.warn('[AiChat] selectHistoryConversation fallback failed', e)
    }

    return false
  }

  const queueHistoryConversationSelection = (conversationItem: any, fallback?: any) => {
    pendingHistoryConversationRef.current = { item: conversationItem, fallback }
    if (trySelectHistoryConversation(conversationItem, fallback)) {
      pendingHistoryConversationRef.current = null
    }
  }
  if (getUserInfoState === 'loading') {
    return <Loading />
  }
  if (getUserInfoState === 'failed') {
    return <div>获取用户信息失败</div>
  }

  const agentDisplayName = currentAgent?.name || currentAgent?.label || '智能体'
  const agentIntroText = `Hi你好，我是${agentDisplayName}`

  return (
    <Suspense fallback={<Loading />}>
      <div className='ChatWrap'>

        {!isHistoryOpen && (
          <div className='setIcon' onClick={handleSettingsClick}>
            <SettingIcon />
          </div>
        )}
        <ChatUI
          key={chatKey}
          navbar={{
            showLogo: false,
            showCloseButton: false,
            title: '',
          }}
          welcome={welcomeConfig ?? undefined}
          renderNavbar={() => null}
          operationConfig={{
            text: [],
            web: [],
            image: [],
            file: []
          }}
          historyConversation={{
            navbar: {
              showLogo: false,
              title: '聊天记录',
              showNewButton: false,
              showCloseButton: false,
              showReturnButton: true,
            },
            historyPanelStateCallback: (isOpen: boolean) => {
              setIsHistoryOpen(isOpen)
            },
            // 自定义会话点击事件
            customConversationClick: async (conversationItem: any, selectHistoryConversation: any) => {
              console.log('自定义会话点击回调', conversationItem);
              // 若会话带 agentId，则进入智能体模式并选中该 agent
              try {
                if (conversationItem?.agentId) {
                  const list = storedAgents || []
                  const agent = list.find(
                    (a) => (a.agentId && a.agentId === conversationItem.agentId) || (a.skillId != null && String(a.skillId) === String(conversationItem.agentId))
                  )
                  if (agent) {
                    await enterAgentModeRef.current?.(agent, { remountChatUI: false })
                  } else {
                    // agent 不在当前列表中，构造并添加回来，并调用保存接口
                    const newAgent = {
                      agentId: conversationItem.agentId,
                      onClick: () => { },
                    }
                    setStoredAgents((prev) => [newAgent, ...(prev || [])])
                    saveSingleAgent(newAgent).then((success) => {
                      if (!success) messageApi.warning('智能体已添加到本地，云端保存失败')
                    }).catch(() => messageApi.warning('智能体已添加到本地，云端保存异常'))
                    await enterAgentModeRef.current?.(newAgent, { remountChatUI: false })
                  }
                } else if (isAgentMode) {
                  exitAgentMode({ remountChatUI: false })
                }
              } finally {
                // 必须调用 selectHistoryConversation 触发内部切换会话逻辑
                queueHistoryConversationSelection(conversationItem, selectHistoryConversation)
              }
            },
            showDeleteConversation: true
          }}
          messageContainerConfig={{}}
          ref={chatUiRef}
          config={{ ...config, VariableConfigs: variableConfigs ?? undefined }}
          actions={actions}
          renderWelcome={((props: any) => {
            if (showXZLComponent) return <XZLParamExtractionComponent {...props} xzlParamData={xzlParamData} />
            const openMessages = props?.guideWelcome?.openMessages
            console.log('props', props, "onsend", chatUiRef.current?.chatContext?.onSend);

            return (
              <div style={{ height: '100%', position: 'relative', display: 'flex', flexDirection: 'column' }}>
                {/* Exit icon shown when in agent mode */}
                {isAgentMode && (
                  <div style={{ position: 'absolute', left: 8, top: 8, zIndex: 20 }} onClick={() => exitAgentMode()}>
                    <Button type='text' icon={<LeftOutlined />} aria-label='退出智能体模式' />
                    退出智能体模式
                  </div>
                )}

                <div style={{ flex: 1, overflow: isAgentMode ? 'hidden' : 'auto', paddingTop: isAgentMode ? 36 : 0 }}>
                  {isAgentMode ? (
                    openMessages?.length ? (
                      <div className="GuidePagePC agent-guide-page">
                        <div className="ChatContent">
                          <div className="centerContent agent-open-messages">
                            <div className="AgentIntro">
                              <span className="AgentIntroText">{agentIntroText}</span>
                              <div className="OpenMessageList">
                                {openMessages.map((item: any, index: number) => {
                                  if (item?.type === 'text') {
                                    return <div className="WelcomeMsg" key={index}>{item?.content}</div>
                                  }
                                  if (item?.type === 'list') {
                                    return (
                                      <div
                                        key={index}
                                        className="RelateQuestion"
                                        onClick={() => chatUiRef.current?.chatContext?.onSend?.('text', item?.content)}
                                      >
                                        {item?.content}
                                      </div>
                                    )
                                  }
                                  return <div className="WelcomeMsg" key={index}>{item?.content}</div>
                                })}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null
                  ) : (
                    <GuidePage {...props} />
                  )}
                </div>
              </div>
            )
          }) as any}

          onReportLog={onReportLog}
          inputOptions={{
            minRows: 2,
          }}
          composerConfig={{
            ...configSkills,
            AgentEntrySlot:
              (storedAgents || []).length > 0 ? (
                <AgentSelect
                  defaultOption={{
                    label: 'web助手',
                    icon: <img src={chatLogo} alt="" style={{ width: 16, height: 16, flexShrink: 0 }} />,
                  }}
                  onChange={(value) => {
                    if (value === WEB_ASSISTANT_VALUE) {
                      exitAgentMode()
                      return
                    }
                    const agent = (storedAgents || []).find((a) => a.agentId === value || a.skillId === value)
                    if (agent) enterAgentMode(agent)
                  }}
                  onAgentDeleted={(agent) => {
                    setStoredAgents((prev) =>
                      (prev || []).filter(
                        (a) =>
                          !(
                            (agent.agentId && a.agentId === agent.agentId) ||
                            (agent.skillId != null && String(a.skillId) === String(agent.skillId))
                          )
                      )
                    )
                  }}
                  style={{ width: 260 }}
                  value={currentAgent ? (currentAgent.agentId || currentAgent.skillId) : WEB_ASSISTANT_VALUE}
                />
              ) : null,
          }}
          renderFooterVersion={() => <FooterVersion />}
          showStopAnswer={true}
          showToken={false} // 不展示消耗的token数量
          showHallucination={false} // 不展示合规话术
        />
        {contextHolder}
      </div>
    </Suspense>
  )
}
