// A chat bubble with a tick inside: the message has reached.
const Logo = ({ big }) => (
  <span className={`inline-flex items-center font-bold tracking-tight ${big ? 'gap-3 text-2xl' : 'gap-2.5 text-lg'}`}>
    <svg viewBox='8 6 54 54' className={big ? 'size-11' : 'size-8'} aria-hidden='true'>
      <path fill='#7a3ff2' d='M26 8h18a16 16 0 0 1 16 16v6a16 16 0 0 1-16 16h-1v11L30 46h-4a16 16 0 0 1-16-16v-6A16 16 0 0 1 26 8Z' />
      <path fill='none' stroke='#fff' strokeWidth='5' strokeLinecap='round' strokeLinejoin='round' d='m24 28 7 7 14-15' />
    </svg>
    Instant Chat
  </span>
)

export default Logo
