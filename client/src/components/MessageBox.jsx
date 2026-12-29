import { useContext, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { ImagePlus, SendHorizontal, X } from 'lucide-react'
import { ChatContext } from '../context/ChatContext'
import { readPhoto } from '../lib/photo'
import Quote from './Quote'

// The box at the bottom: type a message, or send a photo. replyTo is the message that I am answering.
const MessageBox = ({ input, replyTo, setReplyId }) => {
  const { sendMessage, sendTyping } = useContext(ChatContext)
  const [text, setText] = useState('')
  const lastTyping = useRef(0)

  const type = (event) => {
    setText(event.target.value)

    // Tell the other person "typing", but not more than once in 1.5 seconds.
    if (Date.now() - lastTyping.current > 1500) {
      lastTyping.current = Date.now()
      sendTyping()
    }
  }

  const send = async (event) => {
    event.preventDefault()
    const message = text.trim()
    if (!message) return

    setText('')
    setReplyId(null)
    lastTyping.current = 0 // so "typing" shows at once for the next message
    const isSent = await sendMessage({ text: message, replyTo })
    if (isSent) return

    // Not sent: give the text and the reply back, so they are not lost.
    setText((newText) => newText || message)
    setReplyId((newId) => newId || replyTo?._id)
  }

  const sendPhoto = async (event) => {
    const file = event.target.files[0]
    event.target.value = '' // so the same photo can be chosen again
    if (!file) return

    try {
      const image = await readPhoto(file)
      setReplyId(null)
      await sendMessage({ image, replyTo })
    } catch (error) {
      toast.error(error.message)
    }
  }

  return (
    <form onSubmit={send} className='border-t border-line bg-white px-3 py-3 sm:px-6'>
      {replyTo && (
        <div className='mx-auto mb-3 grid max-w-3xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2'>
          <Quote message={replyTo} />
          <button type='button' onClick={() => setReplyId(null)} aria-label='Cancel reply' className='rounded-full p-2 text-soft hover:bg-paper hover:text-ink'><X className='size-5' /></button>
        </div>
      )}
      <div className='mx-auto flex max-w-3xl items-center gap-2'>
        <label title='Send a photo' className='cursor-pointer rounded-full p-2.5 text-soft focus-within:bg-paper hover:bg-paper hover:text-violet'>
          <ImagePlus className='size-6' />
          <input type='file' accept='image/*' onChange={sendPhoto} aria-label='Send a photo' className='sr-only' />
        </label>
        <input
          ref={input}
          value={text}
          onChange={type}
          onKeyDown={(event) => event.key === 'Escape' && setReplyId(null)}
          maxLength={2000}
          autoComplete='off'
          placeholder='Type a message'
          aria-label='Type a message'
          className='min-w-0 flex-1 rounded-theirs border border-line bg-paper px-4 py-3 outline-none focus:border-violet'
        />
        <button disabled={!text.trim()} aria-label='Send' className='rounded-mine bg-violet p-3.5 text-white transition hover:brightness-110 disabled:opacity-40'>
          <SendHorizontal className='size-5' />
        </button>
      </div>
    </form>
  )
}

export default MessageBox
