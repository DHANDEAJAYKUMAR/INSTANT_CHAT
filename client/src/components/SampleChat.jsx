import { useEffect, useState } from 'react'
import Bubble from './Bubble'

const talk = [
  { mine: false, text: 'Did you reach home?' },
  { mine: true, text: 'Yes, just now' },
  { mine: false, text: 'Good. Send me the notes when you are free' },
]

// A short sample on the login page. It plays one time: typing dots, then the message.
const SampleChat = () => {
  const [step, setStep] = useState(0)
  const shown = Math.floor(step / 2)
  const isTyping = step % 2 === 1

  useEffect(() => {
    if (step >= talk.length * 2) return
    const timer = setTimeout(() => setStep(step + 1), isTyping ? 1100 : 600)
    return () => clearTimeout(timer)
  }, [step, isTyping])

  const next = talk[shown]

  return (
    <div className='grid min-h-52 content-start gap-2' aria-hidden='true'>
      {talk.slice(0, shown).map((message, index) => (
        <div key={message.text} className='text-ink'>
          <Bubble message={{ text: message.text, seen: index < shown - 1 }} isMine={message.mine} />
        </div>
      ))}
      {isTyping && next && (
        <span className={`px-4 py-2.5 ${next.mine ? 'justify-self-end rounded-mine bg-violet text-white' : 'justify-self-start rounded-theirs bg-white text-violet'}`}>
          <span className='dots'><i /><i /><i /></span>
        </span>
      )}
    </div>
  )
}

export default SampleChat
