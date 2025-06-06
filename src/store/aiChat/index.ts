import { createSlice } from '@reduxjs/toolkit'
import { WechatOutlined, AppstoreOutlined } from '@ant-design/icons'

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
}

const counterSlice = createSlice({
  name: 'aiChat',
  initialState: { tabType: TAB_TYPE_CONFIG.CHAR.value } as IAiChatState,
  reducers: {
    handleTabType: (state, action) => {
      state.tabType = action.payload
    },
  },
})

export const { handleTabType } = counterSlice.actions

export default counterSlice.reducer
