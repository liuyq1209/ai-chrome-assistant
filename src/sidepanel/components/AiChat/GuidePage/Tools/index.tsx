import { building } from '@src/common/images'

export default () => {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <img style={{ width: '288px' }} src={building} alt="" />
    </div>
  )
}
