import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { AuthContext } from './AuthContext'

// eslint-disable-next-line react-refresh/only-export-components
export const ChatContext = createContext()

const MINUTE = 60 * 1000

// If the same message comes twice (live and from the database), keep it only once.
const unique = (messages) => [...new Map(messages.map((message) => [message._id, message])).values()]

// Keeps the people list, the open chat and its messages.
export const ChatProvider = ({ children }) => {
  const { user, socket, request } = useContext(AuthContext)
  const userId = user?._id
  const [users, setUsers] = useState(null) // null = still loading
  const [loadError, setLoadError] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [messages, setMessages] = useState(null)
  const [typingId, setTypingId] = useState(null)

  // Live events come at any time, so they need the newest selected id.
  const openId = useRef(null)
  const knownIds = useRef(null) // people who are already in my list

  const changeUser = useCallback((id, change) => {
    setUsers((old) => old?.map((person) => (person._id === id ? { ...person, ...change(person) } : person)))
  }, [])

  const markMineAsSeen = useCallback((id) => {
    setMessages((old) => old?.map((message) => (message.receiverId === id && !message.sending ? { ...message, seen: true } : message)))
  }, [])

  const loadMessages = useCallback(async (id) => {
    const data = await request('get', `/api/messages/${id}`)
    if (openId.current !== id) return // another chat was opened meanwhile

    setMessages((old) => unique([...data.messages, ...(old || []).filter((message) => message.sending)]))
    changeUser(id, () => ({ unseen: 0 }))
  }, [request, changeUser])

  // Gets the list again from the database. If the open chat has something new, gets that also.
  // So even if the live connection was closed for some time, no message is missed.
  const sync = useCallback(async () => {
    try {
      const data = await request('get', '/api/messages/users')
      knownIds.current = data.users.map((person) => person._id)
      setUsers(data.users)
      setLoadError('')

      const person = data.users.find((one) => one._id === openId.current)
      if (person?.unseen > 0 && !document.hidden) await loadMessages(person._id)
      if (person?.lastMessage?.seen) markMineAsSeen(person._id)
    } catch (error) {
      setLoadError(error.message)
    }
  }, [request, loadMessages, markMineAsSeen])

  const openChat = async (id) => {
    openId.current = id
    setSelectedId(id)
    setMessages(null)
    if (!id) return

    try {
      await loadMessages(id)
    } catch (error) {
      toast.error(error.message)
    }
  }

  // Shows my message at once, then saves it. If saving fails, takes it back and returns false.
  const sendMessage = async ({ text = '', image = '' }) => {
    const receiverId = openId.current
    const draft = { _id: `draft-${Date.now()}`, senderId: user._id, receiverId, text, image, createdAt: new Date(), sending: true }
    setMessages((old) => [...(old || []), draft])

    try {
      const { message } = await request('post', `/api/messages/send/${receiverId}`, { text, image })
      setMessages((old) => old && unique(old.map((one) => (one._id === draft._id ? message : one))))
      changeUser(receiverId, () => ({ lastMessage: message }))
      return true
    } catch (error) {
      setMessages((old) => old?.filter((one) => one._id !== draft._id))
      toast.error(error.message)
      return false
    }
  }

  const sendTyping = () => socket?.emit('typing', openId.current)

  // Live events from the server
  useEffect(() => {
    if (!socket) return
    let typingTimer

    // Somebody who is not in my list has just created an account, so get the list again.
    const checkNewPeople = (ids) => {
      const known = knownIds.current
      if (known && ids.some((id) => id !== userId && !known.includes(id))) sync()
    }

    const onNewMessage = (message) => {
      const from = message.senderId
      const isOpen = from === openId.current

      checkNewPeople([from])

      setTypingId((id) => (id === from ? null : id))
      if (isOpen) setMessages((old) => unique([...(old || []), message]))
      if (isOpen && !document.hidden) request('put', `/api/messages/seen/${from}`).catch(() => {})

      changeUser(from, (person) => ({ online: true, lastMessage: message, unseen: isOpen && !document.hidden ? 0 : person.unseen + 1 }))
    }

    const onTyping = (id) => {
      setTypingId(id)
      clearTimeout(typingTimer)
      typingTimer = setTimeout(() => setTypingId(null), 2500)
    }

    const onSeen = (id) => {
      markMineAsSeen(id)
      changeUser(id, (person) => ({ lastMessage: person.lastMessage && { ...person.lastMessage, seen: true } }))
    }

    const onOnline = (ids) => {
      checkNewPeople(ids)
      setUsers((old) => old?.map((person) => {
        const online = ids.includes(person._id)
        return online === person.online ? person : { ...person, online, lastSeen: new Date() }
      }))
    }

    const events = { connect: sync, newMessage: onNewMessage, typing: onTyping, messagesSeen: onSeen, getOnlineUsers: onOnline }
    for (const name in events) socket.on(name, events[name])

    return () => {
      clearTimeout(typingTimer)
      for (const name in events) socket.off(name, events[name])
    }
  }, [socket, userId, request, changeUser, markMineAsSeen, sync])

  // Backup for the live connection. It also closes the connection when nobody is using the page.
  useEffect(() => {
    if (!socket) return
    let lastActivity = Date.now()
    let lastSync = Date.now()
    sync()

    const check = () => {
      const quiet = Date.now() - lastActivity
      if (quiet > 10 * MINUTE || (document.hidden && quiet > 3 * MINUTE)) return socket.disconnect()
      if (!socket.active) socket.connect()

      // If the live connection is on, check the database every 20 seconds. If it is off, every 4 seconds.
      const pause = socket.connected ? 20 * 1000 : 4 * 1000
      if (!document.hidden && Date.now() - lastSync >= pause) {
        lastSync = Date.now()
        sync()
      }
    }

    const onActivity = () => {
      lastActivity = Date.now()
      if (!socket.active) check()
    }

    // The user came back to this tab: get everything new at once.
    const onTabChange = () => {
      if (document.hidden) return
      lastActivity = Date.now()
      lastSync = 0
      check()
    }

    const timer = setInterval(check, 4000)
    document.addEventListener('visibilitychange', onTabChange)
    window.addEventListener('pointerdown', onActivity)
    window.addEventListener('keydown', onActivity)

    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onTabChange)
      window.removeEventListener('pointerdown', onActivity)
      window.removeEventListener('keydown', onActivity)
    }
  }, [socket, sync])

  // Unread count in the browser tab: (2) Instant Chat
  const unread = users?.reduce((total, person) => total + person.unseen, 0) || 0
  useEffect(() => {
    document.title = unread ? `(${unread}) Instant Chat` : 'Instant Chat'
    return () => { document.title = 'Instant Chat' }
  }, [unread])

  const selectedUser = users?.find((person) => person._id === selectedId) || null

  return (
    <ChatContext.Provider value={{ users, loadError, sync, selectedUser, openChat, messages, sendMessage, sendTyping, typingId }}>
      {children}
    </ChatContext.Provider>
  )
}
