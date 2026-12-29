import { useContext, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Info } from 'lucide-react'
import { AuthContext } from '../context/AuthContext'
import { ChatContext } from '../context/ChatContext'
import { clock, dayName } from '../lib/time'
import Avatar from './Avatar'
import Bubble from './Bubble'
import ForwardBox from './ForwardBox'
import MessageBox from './MessageBox'
import MessageMenu from './MessageMenu'
import Quote from './Quote'

const ChatContainer = ({ onInfo }) => {
  const { user } = useContext(AuthContext)
  const { selectedUser, openChat, messages, typingId } = useContext(ChatContext)
  const [replyId, setReplyId] = useState(null)
  const [forwarding, setForwarding] = useState(null) // the message that I want to forward
  const list = useRef(null)
  const input = useRef(null)
  const isTyping = typingId === selectedUser._id

  // If that message is deleted while I am typing, nothing is found here, so the reply also closes.
  const replyTo = messages?.find((message) => message._id === replyId)

  const reply = (message) => {
    setReplyId(message._id)
    input.current.focus()
  }

  // Click on the old message inside a reply: go up to it and light it for a moment.
  const goTo = (message) => {
    const bubble = document.getElementById(message._id)
    bubble?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    bubble?.animate([{ boxShadow: '0 0 0 5px #ffd25e' }, { boxShadow: '0 0 0 5px #ffd25e', offset: 0.6 }, { boxShadow: '0 0 0 5px transparent' }], 1800)
  }

  // Show the newest message. If the user is reading old messages above, do not disturb.
  const goDown = (always) => {
    const box = list.current
    const isNearEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 400
    if (always || isNearEnd) box.scrollTop = box.scrollHeight
  }

  const lastMessage = messages?.at(-1)
  const isSending = Boolean(lastMessage?.sending)

  useEffect(() => goDown(true), [messages === null]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => goDown(isSending), [lastMessage?._id, isSending, isTyping, replyTo?._id])

  return (
    <section className='flex h-dvh min-h-0 min-w-0 flex-col'>
      <header className='flex items-center gap-3 border-b border-line bg-white px-3 py-3 sm:px-5'>
        <button onClick={() => openChat(null)} aria-label='Back to people' className='p-1.5 md:hidden'><ArrowLeft /></button>
        <Avatar person={selectedUser} />
        <div className='min-w-0 flex-1'>
          <h1 className='truncate text-lg leading-tight font-semibold'>{selectedUser.fullName}</h1>
          <Status person={selectedUser} isTyping={isTyping} />
        </div>
        <button onClick={onInfo} aria-label='About this person' title='About this person' className='rounded-full p-2.5 text-soft hover:bg-paper hover:text-ink'><Info className='size-5' /></button>
      </header>

      <div ref={list} className='min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6'>
        {messages === null && <p className='py-10 text-center text-soft'>Opening the chat...</p>}
        {messages?.length === 0 && <p className='py-10 text-center text-soft'>No messages yet. Say hello to {selectedUser.fullName}.</p>}

        <ol className='mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-1.5'>
          {messages?.map((message, index) => {
            const day = dayName(message.createdAt)
            const isNewDay = index === 0 || day !== dayName(messages[index - 1].createdAt)
            const isMine = message.senderId === user._id

            return (
              <li key={message._id}>
                {isNewDay && <p className='my-4 text-center text-sm text-soft'>{day}</p>}
                <Bubble
                  message={message}
                  isMine={isMine}
                  onPhotoLoad={() => goDown(false)}
                  quote={message.replyTo && (
                    <button onClick={() => goTo(message.replyTo)} aria-label='Go to the old message' className='mb-1.5 block w-full min-w-40 pointer-coarse:min-w-45 pointer-coarse:pr-5'>
                      <Quote message={message.replyTo} onViolet={isMine} />
                    </button>
                  )}
                  menu={!message.sending && <MessageMenu message={message} isMine={isMine} onReply={() => reply(message)} onForward={() => setForwarding(message)} />}
                />
              </li>
            )
          })}
          {isTyping && (
            <li className='justify-self-start rounded-theirs bg-white px-4 py-2.5 text-violet' aria-label={`${selectedUser.fullName} is typing`}>
              <span className='dots'><i /><i /><i /></span>
            </li>
          )}
        </ol>
      </div>

      <MessageBox input={input} replyTo={replyTo} setReplyId={setReplyId} />
      {forwarding && <ForwardBox message={forwarding} onClose={() => setForwarding(null)} />}
    </section>
  )
}

const Status = ({ person, isTyping }) => {
  if (isTyping) return <p className='text-sm font-medium text-violet'>typing...</p>
  if (person.online) return <p className='text-sm font-medium text-[#0f8a55]'>Online</p>
  if (!person.lastSeen) return <p className='text-sm text-soft'>Offline</p>
  return <p className='text-sm text-soft'>Last seen {dayName(person.lastSeen).toLowerCase()}, {clock(person.lastSeen)}</p>
}

export default ChatContainer
