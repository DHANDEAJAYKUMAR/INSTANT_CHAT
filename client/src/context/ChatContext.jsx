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
  const changes = useRef(0) // goes up when a message is sent, received, seen or deleted

  // Asks the server. If something changed while we were waiting, that answer is already old, so asks again.
  const getFresh = useCallback(async (path) => {
    for (let turn = 1; ; turn++) {
      const before = changes.current
      const data = await request('get', path)
      if (changes.current === before || turn === 3) return data
    }
  }, [request])

  const changeUser = useCallback((id, change) => {
    setUsers((old) => old?.map((person) => (person._id === id ? { ...person, ...change(person) } : person)))
  }, [])

  const markMineAsSeen = useCallback((id) => {
    setMessages((old) => old?.map((message) => (message.receiverId === id && !message.sending ? { ...message, seen: true } : message)))
  }, [])

  // Takes one message out of the open chat, and out of the replies that show it.
  const takeOut = useCallback((id) => {
    changes.current++
    setMessages((old) => old
      ?.filter((message) => message._id !== id)
      .map((message) => (message.replyTo?._id === id ? { ...message, replyTo: null } : message)))
  }, [])

  const emptyChat = useCallback((id) => {
    changes.current++
    if (openId.current === id) setMessages([])
  }, [])

  const loadMessages = useCallback(async (id) => {
    const data = await getFresh(`/api/messages/${id}`)
    if (openId.current !== id) return // another chat was opened meanwhile

    setMessages((old) => unique([...data.messages, ...(old || []).filter((message) => message.sending)]))
    changeUser(id, () => ({ unseen: 0 }))
  }, [getFresh, changeUser])

  // Gets the list and the open chat again from the database.
  // So even if the live connection was closed for some time, nothing is missed: new, seen or deleted messages.
  const sync = useCallback(async () => {
    try {
      const data = await getFresh('/api/messages/users')
      knownIds.current = data.users.map((person) => person._id)
      setUsers(data.users)
      setLoadError('')

      if (openId.current && !document.hidden) await loadMessages(openId.current)
    } catch (error) {
      setLoadError(error.message)
    }
  }, [getFresh, loadMessages])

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
  // replyTo is the old message that I am answering. forwardId is the id of the message that I am forwarding.
  const sendMessage = async ({ text = '', image = '', replyTo, forwardId, receiverId = openId.current }) => {
    const draft = { _id: `draft-${Date.now()}`, senderId: user._id, receiverId, text, image, replyTo, forwarded: Boolean(forwardId), createdAt: new Date(), sending: true }
    if (openId.current === receiverId) setMessages((old) => [...(old || []), draft])

    try {
      const content = forwardId ? { forwardId } : { text, image, replyTo: replyTo?._id }
      const { message } = await request('post', `/api/messages/send/${receiverId}`, content)
      changes.current++
      setMessages((old) => old && unique(old.map((one) => (one._id === draft._id ? message : one))))
      changeUser(receiverId, () => ({ lastMessage: message }))
      return true
    } catch (error) {
      setMessages((old) => old?.filter((one) => one._id !== draft._id))
      toast.error(error.message)
      return false
    }
  }

  // Opens the chat of that person first, so that I can see the message there.
  const forwardMessage = async ({ _id, text, image }, receiverId) => {
    if (openId.current !== receiverId) await openChat(receiverId)
    await sendMessage({ text, image, forwardId: _id, receiverId })
  }

  // forEveryone true: the message goes from both sides. false: it goes only from my side.
  const deleteMessage = async ({ _id }, forEveryone) => {
    takeOut(_id) // at once on my screen

    try {
      await (forEveryone ? request('delete', `/api/messages/${_id}`) : request('put', `/api/messages/hide/${_id}`))
      changes.current++
    } catch (error) {
      toast.error(error.message)
    }
    sync() // for the last message on the left. And if deleting failed, the message comes back.
  }

  // Deletes the whole open chat, only from my side.
  const clearChat = async () => {
    const id = openId.current
    try {
      await request('put', `/api/messages/clear/${id}`)
      emptyChat(id)
      sync()
      return true
    } catch (error) {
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

      changes.current++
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
      changes.current++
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

    // Deleted by the other person, or by me in another tab. Then the last message and the unread number also change.
    const onDeleted = (id) => {
      takeOut(id)
      sync()
    }

    const onCleared = (id) => {
      emptyChat(id)
      sync()
    }

    const events = {
      connect: sync,
      newMessage: onNewMessage,
      typing: onTyping,
      messagesSeen: onSeen,
      messageDeleted: onDeleted,
      chatCleared: onCleared,
      getOnlineUsers: onOnline,
    }
    for (const name in events) socket.on(name, events[name])

    return () => {
      clearTimeout(typingTimer)
      for (const name in events) socket.off(name, events[name])
    }
  }, [socket, userId, request, changeUser, markMineAsSeen, takeOut, emptyChat, sync])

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
    <ChatContext.Provider value={{ users, loadError, sync, selectedUser, openChat, messages, sendMessage, forwardMessage, deleteMessage, clearChat, sendTyping, typingId }}>
      {children}
    </ChatContext.Provider>
  )
}
