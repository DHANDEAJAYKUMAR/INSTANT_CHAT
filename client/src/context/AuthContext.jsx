import { createContext, useCallback, useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import toast from 'react-hot-toast'
import { API_URL } from '../config'
import { callServer } from '../lib/server'
import { clearToken, getToken, saveToken } from '../lib/token'

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext()

// Keeps the logged in user and the live connection. Every page can read them with useContext(AuthContext).
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [socket, setSocket] = useState(null)
  const [checking, setChecking] = useState(Boolean(getToken()))
  const userId = user?._id

  const logout = useCallback(() => {
    clearToken()
    setUser(null)
  }, [])

  // Same as callServer, but if the login is over it also takes the user to the login page.
  const request = useCallback(async (method, path, data) => {
    try {
      return await callServer(method, path, data)
    } catch (error) {
      if (error.status === 401) logout()
      throw error
    }
  }, [logout])

  // When the site opens with a saved token, ask the server who this is.
  useEffect(() => {
    if (!getToken()) return
    request('get', '/api/auth/check')
      .then((data) => setUser(data.user), (error) => toast.error(error.message))
      .finally(() => setChecking(false))
  }, [request])

  // Open the live connection after login, and close it after logout.
  useEffect(() => {
    if (!userId) return
    const connection = io(API_URL, { auth: { token: getToken() }, transports: ['websocket'] })
    setSocket(connection)

    return () => {
      connection.disconnect()
      setSocket(null)
    }
  }, [userId])

  // "way" is login, signup or demo.
  const enter = async (way, details) => {
    const data = await callServer('post', `/api/auth/${way}`, details)
    saveToken(data.token, data.user.isGuest)
    setUser(data.user)
  }

  const updateProfile = async (details) => {
    const data = await request('put', '/api/auth/update-profile', details)
    setUser(data.user)
  }

  return (
    <AuthContext.Provider value={{ user, socket, checking, request, enter, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  )
}
