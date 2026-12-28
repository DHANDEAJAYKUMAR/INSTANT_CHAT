import { useContext } from 'react'
import { X } from 'lucide-react'
import { ChatContext } from '../context/ChatContext'
import Avatar from './Avatar'

// About the other person: photo, bio and the photos shared in this chat.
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
    </aside>
  )
}

export default RightSidebar
