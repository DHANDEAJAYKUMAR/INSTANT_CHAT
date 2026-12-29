import { useContext, useLayoutEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { ChevronDown, Copy, Forward, Reply, Trash2 } from 'lucide-react'
import { ChatContext } from '../context/ChatContext'
import { copyPhoto } from '../lib/photo'

// The down arrow in the corner of a message, and the options that it opens.
// On a laptop the arrow comes when the mouse is on the message. On a phone it is always there.
const MessageMenu = ({ message, isMine, onReply, onForward }) => {
  const { deleteMessage } = useContext(ChatContext)
  const [isOpen, setIsOpen] = useState(false)
  const arrow = useRef(null)
  const menu = useRef(null)

  // Open the menu below the arrow, but always fully inside the screen.
  useLayoutEffect(() => {
    if (!isOpen) return
    const box = menu.current
    box.showModal()

    const corner = arrow.current.getBoundingClientRect()
    const fit = (place, size, screen) => `${Math.max(8, Math.min(place, screen - size - 8))}px`
    box.style.left = fit(isMine ? corner.right - box.offsetWidth : corner.left, box.offsetWidth, window.innerWidth)
    box.style.top = fit(corner.top + 32, box.offsetHeight, window.innerHeight)
  }, [isOpen, isMine])

  const copy = async () => {
    try {
      await (message.text ? navigator.clipboard.writeText(message.text) : copyPhoto(message.image))
      toast.success('Copied')
    } catch {
      toast.error('Your browser did not allow copying.')
    }
  }

  const choose = (work) => {
    menu.current.close()
    work()
  }

  // On a photo the arrow has a dark corner behind it. On a text it has the colour of the message, so the text fades out there.
  const isOnPhoto = message.image && !message.replyTo && !message.forwarded
  const look = isOnPhoto
    ? 'top-1.5 right-1.5 size-16 rounded-tr-[13px] bg-radial-[at_100%_0%] from-black/65 to-transparent to-70% text-white'
    : `top-0 right-0 h-8 w-12 rounded-tr-[18px] pointer-coarse:size-10 pointer-coarse:bg-none ${isMine ? 'from-violet text-white' : 'from-white text-soft'} ${message.replyTo ? '' : 'bg-linear-to-l from-60% to-transparent'}`

  return (
    <>
      <button
        ref={arrow}
        onClick={() => setIsOpen(true)}
        aria-label='Message options'
        aria-expanded={isOpen}
        className={`absolute flex items-start justify-end pt-1.5 pr-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 pointer-coarse:opacity-100 ${look}`}
      >
        <ChevronDown className='size-5' />
      </button>

      {isOpen && (
        <dialog
          ref={menu}
          aria-label='Message options'
          onClose={() => setIsOpen(false)}
          onClick={(event) => event.target === menu.current && menu.current.close()} // a click outside the menu
          className={`pop fixed w-56 bg-white py-2 text-ink shadow-xl shadow-plum/25 backdrop:bg-transparent ${isMine ? 'origin-top-right rounded-[18px_4px_18px_18px]' : 'origin-top-left rounded-[4px_18px_18px_18px]'}`}
        >
          <Option icon={Reply} name='Reply' onClick={() => choose(onReply)} />
          <Option icon={Forward} name='Forward' onClick={() => choose(onForward)} />
          <Option icon={Copy} name='Copy' onClick={() => choose(copy)} />
          <hr className='my-2 border-line' />
          <Option icon={Trash2} name='Delete for me' isDelete onClick={() => choose(() => deleteMessage(message, false))} />
          {isMine && <Option icon={Trash2} name='Delete for everyone' isDelete onClick={() => choose(() => deleteMessage(message, true))} />}
        </dialog>
      )}
    </>
  )
}

const Option = ({ icon: Icon, name, isDelete, onClick }) => (
  <button onClick={onClick} className={`flex w-full items-center gap-3 px-4 py-2.5 text-left -outline-offset-3 hover:bg-paper ${isDelete ? 'text-danger' : ''}`}>
    <Icon className='size-5 shrink-0' />
    {name}
  </button>
)

export default MessageMenu
