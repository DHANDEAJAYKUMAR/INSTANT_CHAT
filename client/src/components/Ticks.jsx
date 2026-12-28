import { Check, CheckCheck, Clock3 } from 'lucide-react'

// Clock: sending. One tick: saved. Two gold ticks: the other person has seen it.
const Ticks = ({ message }) => {
  if (message.sending) return <Clock3 className='size-3.5 opacity-70' aria-label='Sending' />
  if (message.seen) return <CheckCheck className='size-4 text-gold' aria-label='Seen' />
  return <Check className='size-4 opacity-70' aria-label='Sent' />
}

export default Ticks
