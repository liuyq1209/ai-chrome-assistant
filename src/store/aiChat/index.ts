import { createSlice } from '@reduxjs/toolkit'
import { WechatOutlined, AppstoreOutlined } from '@src/common/Icons'
import { MessageType } from '@src/common/const'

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
  messageType: String
}

const aiChatSlice = createSlice({
  name: 'aiChat',
  initialState: {
    tabType: TAB_TYPE_CONFIG.CHAR.value,
    messageType: MessageType.GENERAL_MODE.value,
  } as IAiChatState,
  reducers: {
    handleTabType: (state, action) => {
      state.tabType = action.payload
    },
    handleMessageType: (state, action) => {
      state.messageType = action.payload
    },
  },
})

export const { handleTabType, handleMessageType } = aiChatSlice.actions

export default aiChatSlice.reducer
