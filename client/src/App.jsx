import { useContext } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthContext } from './context/AuthContext'
import { ChatProvider } from './context/ChatContext'
import Logo from './components/Logo'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import ProfilePage from './pages/ProfilePage'

const App = () => {
  const { user, checking } = useContext(AuthContext)

  // Wait until the server confirms the saved login, so the login page does not flash.
  if (checking) {
    return <div className='grid min-h-screen place-items-center bg-plum text-white'><Logo big /></div>
  }

  return (
    <>
      <Toaster position='top-center' />
      {user ? (
        // "key" makes a fresh chat for every user, so nothing stays from the previous login.
        <ChatProvider key={user._id}>
          <Routes>
            <Route path='/' element={<HomePage />} />
            <Route path='/profile' element={<ProfilePage />} />
            <Route path='*' element={<Navigate to='/' replace />} />
          </Routes>
        </ChatProvider>
      ) : (
        <Routes>
          <Route path='/login' element={<LoginPage />} />
          <Route path='*' element={<Navigate to='/login' replace />} />
        </Routes>
      )}
    </>
  )
}

export default App
