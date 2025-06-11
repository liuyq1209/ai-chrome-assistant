import { useAppSelector } from '@src/store'

export default () => {
  const userInfo = useAppSelector((state) => state.userInfo.userInfo)
  const token = useAppSelector((state) => state.userInfo.token)

  return {
    userInfo,
    token,
  }
}
