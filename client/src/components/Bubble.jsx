import { clock } from '../lib/time'
import Ticks from './Ticks'

// One message. Mine is violet on the right, the other person's is white on the left.
const Bubble = ({ message, isMine, onPhotoLoad }) => (
  <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
    <div className={`pop max-w-[82%] sm:max-w-[65%] ${isMine ? 'origin-bottom-right rounded-mine bg-violet text-white' : 'origin-bottom-left rounded-theirs bg-white'} ${message.image ? 'p-1.5' : 'px-4 py-2.5'}`}>
      {message.image && (
        <a href={message.sending ? undefined : message.image} target='_blank' rel='noreferrer'>
          <img src={message.image} alt='Photo message' onLoad={onPhotoLoad} className={`max-h-72 min-h-24 min-w-32 rounded-[13px] object-cover ${message.sending ? 'opacity-60' : ''}`} />
        </a>
      )}
      {message.text && <p className='leading-snug wrap-anywhere whitespace-pre-wrap'>{message.text}</p>}
      <p className={`mt-1 flex items-center justify-end gap-1 text-xs ${isMine ? 'text-white/75' : 'text-soft'} ${message.image ? 'px-2 pb-1' : ''}`}>
        {message.createdAt && clock(message.createdAt)}
        {isMine && <Ticks message={message} />}
      </p>
    </div>
  </div>
)

export default Bubble
