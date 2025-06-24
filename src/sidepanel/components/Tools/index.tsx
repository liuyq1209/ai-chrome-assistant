import { building } from '@src/common/images'
import Navbar from '../Navbar'

export default () => {
  return (
    <div>
      <Navbar hideHistory={true} />
      <div
        style={{
          width: '100%',
          marginTop: '40vh',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <img style={{ width: '288px' }} src={building} alt="" />
      </div>
    </div>
  )
}
