import { useContext, useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { ChatContext } from '../context/ChatContext'
import { newestFirst } from '../lib/people'
import Avatar from './Avatar'

// Shows all people. Click on one, and the message goes to that person.
const ForwardBox = ({ message, onClose }) => {
  const { users, forwardMessage } = useContext(ChatContext)
  const box = useRef(null)

  useEffect(() => box.current.showModal(), [])

  const sendTo = (person) => {
    box.current.close()
    forwardMessage(message, person._id)
  }

  return (
    <dialog
      ref={box}
      aria-labelledby='forward-title'
      onClose={onClose}
      onClick={(event) => event.target === box.current && box.current.close()} // a click outside the box
      className='m-auto w-[min(24rem,calc(100vw-2rem))] rounded-theirs bg-white text-ink backdrop:bg-plum/60'
    >
      <div className='flex max-h-[75dvh] flex-col'>
        <header className='flex items-center justify-between py-3 pr-3 pl-5'>
          <h2 id='forward-title' className='text-lg font-semibold'>Forward to</h2>
          <button onClick={() => box.current.close()} aria-label='Close' className='rounded-full p-2 hover:bg-paper'><X /></button>
        </header>
        <ul className='min-h-0 overflow-y-auto px-2 pb-3'>
          {[...users].sort(newestFirst).map((person) => (
            <li key={person._id}>
              <button onClick={() => sendTo(person)} className='flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-paper'>
                <Avatar person={person} />
                <span className='truncate font-medium'>{person.fullName}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  )
}

export default ForwardBox
