import { useContext } from 'react'
import { AuthContext } from '../context/AuthContext'
import { ChatContext } from '../context/ChatContext'

// A small copy of an old message. It is inside a reply, and above the text box while I am typing a reply.
const Quote = ({ message, onViolet }) => {
  const { user } = useContext(AuthContext)
  const { selectedUser } = useContext(ChatContext)

  return (
    <span className={`flex min-w-0 items-center gap-3 rounded-lg border-l-4 py-1.5 pr-2 pl-2.5 text-left text-sm ${onViolet ? 'border-gold bg-black/15' : 'border-violet bg-paper'}`}>
      <span className='min-w-0 flex-1'>
        <span className={`block truncate font-semibold ${onViolet ? 'text-gold' : 'text-violet'}`}>{message.senderId === user._id ? 'You' : selectedUser.fullName}</span>
        <span className='line-clamp-2 wrap-anywhere'>{message.text || 'Photo'}</span>
      </span>
      {message.image && <img src={message.image} alt='' className='size-10 shrink-0 rounded-md object-cover' />}
    </span>
  )
}

export default Quote
