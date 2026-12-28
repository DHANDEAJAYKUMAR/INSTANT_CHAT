import { useContext, useState } from 'react'
import { Link } from 'react-router-dom'
import { LogOut, Search } from 'lucide-react'
import { AuthContext } from '../context/AuthContext'
import { ChatContext } from '../context/ChatContext'
import { shortTime } from '../lib/time'
import Avatar from './Avatar'
import Logo from './Logo'

// People with new messages come first, like any chat app.
const newestFirst = (a, b) => {
  const timeOf = (person) => new Date(person.lastMessage?.createdAt || 0).getTime()
  return timeOf(b) - timeOf(a) || Number(b.online) - Number(a.online) || a.fullName.localeCompare(b.fullName)
}

const ChatSidebar = () => {
  const { user, logout } = useContext(AuthContext)
  const { users, loadError, sync, selectedUser } = useContext(ChatContext)
  const [search, setSearch] = useState('')

  const people = users?.filter((person) => person.fullName.toLowerCase().includes(search.trim().toLowerCase())).sort(newestFirst)

  return (
    <aside className={`flex h-dvh min-h-0 flex-col bg-plum text-white ${selectedUser ? 'max-md:hidden' : ''}`}>
      <header className='flex items-center justify-between px-5 pt-5 pb-4'>
        <Logo />
        <div className='flex items-center gap-1'>
          <Link to='/profile' aria-label='Edit my profile' title='Edit my profile' className='rounded-full p-1.5 hover:bg-plum-soft'>
            <Avatar person={user} size='size-8 text-sm' />
          </Link>
          <button onClick={logout} aria-label='Logout' title='Logout' className='rounded-full p-2.5 text-white/70 hover:bg-plum-soft hover:text-white'>
            <LogOut className='size-5' />
          </button>
        </div>
      </header>

      <label className='mx-5 mb-3 flex items-center gap-2.5 rounded-theirs bg-plum-soft px-4 py-2.5'>
        <Search className='size-4 text-white/60' />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder='Search people' aria-label='Search people' className='w-full bg-transparent outline-none placeholder:text-white/55' />
      </label>

      <div className='min-h-0 flex-1 overflow-y-auto px-2.5 pb-4'>
        {!users && !loadError && <p className='px-3 py-6 text-white/65'>Opening your chats...</p>}
        {!users && loadError && (
          <div className='px-3 py-6'>
            <p role='alert'>{loadError}</p>
            <button onClick={sync} className='mt-3 rounded-mine bg-violet px-5 py-2.5 font-medium'>Try again</button>
          </div>
        )}
        {users?.length === 0 && <p className='px-3 py-6 text-white/65'>Nobody else has an account yet. When a friend creates one, you will see them here.</p>}
        {users?.length > 0 && people.length === 0 && <p className='px-3 py-6 text-white/65'>Nobody found with this name.</p>}

        <ul>{people?.map((person) => <Person key={person._id} person={person} />)}</ul>
      </div>
    </aside>
  )
}

const Person = ({ person }) => {
  const { user } = useContext(AuthContext)
  const { selectedUser, openChat, typingId } = useContext(ChatContext)
  const { lastMessage, unseen } = person

  const isTyping = typingId === person._id
  const preview = lastMessage
    ? `${lastMessage.senderId === user._id ? 'You: ' : ''}${lastMessage.text || 'Photo'}`
    : person.bio

  return (
    <li>
      <button
        onClick={() => openChat(person._id)}
        aria-current={selectedUser?._id === person._id}
        className='flex w-full items-center gap-3 rounded-2xl px-2.5 py-2.5 text-left hover:bg-plum-soft aria-[current=true]:bg-plum-soft'
      >
        <Avatar person={person} showOnline />
        <span className='min-w-0 flex-1'>
          <span className='flex items-baseline justify-between gap-2'>
            <span className='truncate font-medium'>{person.fullName}</span>
            {lastMessage && <span className={`shrink-0 text-xs ${unseen ? 'text-gold' : 'text-white/55'}`}>{shortTime(lastMessage.createdAt)}</span>}
          </span>
          <span className='mt-0.5 flex items-center justify-between gap-2'>
            <span className={`truncate text-sm ${isTyping ? 'text-gold' : unseen ? 'text-white' : 'text-white/60'}`}>{isTyping ? 'typing...' : preview}</span>
            {unseen > 0 && <span className='grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-gold px-1.5 text-xs font-bold text-plum' aria-label={`${unseen} unread`}>{unseen}</span>}
          </span>
        </span>
      </button>
    </li>
  )
}

export default ChatSidebar
