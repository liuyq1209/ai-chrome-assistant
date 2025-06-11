import { createSlice } from '@reduxjs/toolkit'
import { WechatOutlined, AppstoreOutlined } from '@src/common/Icons'

export const TAB_TYPE_CONFIG = {
  CHAR: {
    value: '聊天模式',
    Icon: WechatOutlined,
  },
  TOOL: {
    value: '更多功能',
    Icon: AppstoreOutlined,
  },
} as const

export type TtabType =
  (typeof TAB_TYPE_CONFIG)[keyof typeof TAB_TYPE_CONFIG]['value']

export interface IAiChatState {
  tabType: TtabType
  conversationId: String // 会话id
}

const aiChatSlice = createSlice({
  name: 'aiChat',
  initialState: {
    tabType: TAB_TYPE_CONFIG.CHAR.value,
    conversationId: '',
  } as IAiChatState,
  reducers: {
    handleTabType: (state, action) => {
      state.tabType = action.payload
    },
    handleConversationId: (state, action) => {
      state.conversationId = action.payload
    },
  },
})

export const { handleTabType, handleConversationId } = aiChatSlice.actions

export default aiChatSlice.reducer
