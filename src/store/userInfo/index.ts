import { createSlice } from '@reduxjs/toolkit'

const userInfoSlice = createSlice({
  name: 'userInfo',
  initialState: { userInfo: null, token: null },
  reducers: {
    handleUserInfo: (state, action) => {
      state.userInfo = action.payload
    },
    handleToken: (state, action) => {
      state.token = action.payload
    },
  },
})

export const { handleUserInfo, handleToken } = userInfoSlice.actions

export default userInfoSlice.reducer
