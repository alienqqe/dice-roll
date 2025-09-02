import RollDice from './components/RollDice'
import Navbar from './components/Navbar'

export default function Home() {
  return (
    <>
      <Navbar />
      <div
        className='d-flex align-items-center justify-content-center'
        style={{ width: '100vw', height: '100vh' }}
      >
        <RollDice />
      </div>
    </>
  )
}
