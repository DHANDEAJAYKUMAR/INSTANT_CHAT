import { useContext, useState } from 'react'
import toast from 'react-hot-toast'
import { Trash2, X } from 'lucide-react'
import { ChatContext } from '../context/ChatContext'
import Avatar from './Avatar'

// About the other person: photo, bio, the photos shared in this chat, and "Clear chat".
const RightSidebar = ({ onClose }) => {
  const { selectedUser, messages } = useContext(ChatContext)
  const photos = (messages || []).filter((message) => message.image && !message.sending).reverse()

  return (
    <aside className='h-dvh overflow-y-auto border-l border-line bg-white p-6 max-lg:fixed max-lg:inset-0 max-lg:z-20'>
      <button onClick={onClose} aria-label='Close' className='-mt-2 -mr-2 ml-auto block rounded-full p-2 hover:bg-paper'><X /></button>

      <div className='grid justify-items-center gap-1 text-center'>
        <Avatar person={selectedUser} size='size-24 text-3xl' />
        <h2 className='mt-3 text-xl font-semibold'>{selectedUser.fullName}</h2>
        <p className='wrap-anywhere text-soft'>{selectedUser.bio}</p>
      </div>

      <h3 className='mt-8 mb-3 font-semibold'>Shared photos</h3>
      {photos.length === 0 && <p className='text-soft'>No photos in this chat yet.</p>}
      <ul className='grid grid-cols-3 gap-2'>
        {photos.map((message) => (
          <li key={message._id}>
            <a href={message.image} target='_blank' rel='noreferrer'>
              <img src={message.image} alt='Shared in this chat' loading='lazy' className='aspect-square w-full rounded-xl object-cover' />
            </a>
          </li>
        ))}
      </ul>

      {messages?.length > 0 && <ClearChat key={selectedUser._id} onDone={onClose} />}
    </aside>
  )
}

// Asks once before clearing, because a cleared chat cannot come back.
const ClearChat = ({ onDone }) => {
  const { clearChat } = useContext(ChatContext)
  const [isAsking, setIsAsking] = useState(false)

  const clear = async () => {
    if (!await clearChat()) return
    toast.success('Chat cleared')
    onDone()
  }

  if (!isAsking) {
    return (
      <button onClick={() => setIsAsking(true)} className='mt-8 -ml-3 flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-medium text-danger hover:bg-paper'>
        <Trash2 className='size-5' />Clear chat
      </button>
    )
  }

  return (
    <div className='mt-8 rounded-theirs bg-paper p-4'>
      <p>This deletes all messages of this chat from your side. The other person still has them.</p>
      <div className='mt-4 flex gap-2'>
        <button onClick={clear} className='rounded-mine bg-danger px-4 py-2.5 font-medium text-white hover:brightness-110'>Clear chat</button>
        <button onClick={() => setIsAsking(false)} className='rounded-mine px-4 py-2.5 font-medium hover:bg-white'>Cancel</button>
      </div>
    </div>
  )
}

export default RightSidebar
