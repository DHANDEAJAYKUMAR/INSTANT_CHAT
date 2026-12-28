const COLORS = ['#7a3ff2', '#b0308a', '#0e7c86', '#b4530a', '#2f6fdb', '#4d7c0f']

// Profile photo. If there is no photo, shows the first letters of the name in a colour.
const Avatar = ({ person, size = 'size-11', showOnline }) => {
  const { fullName, profilePic, online } = person
  const letters = fullName.split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()
  const color = COLORS[[...fullName].reduce((sum, letter) => sum + letter.codePointAt(0), 0) % COLORS.length]

  return (
    <span className={`relative inline-block shrink-0 ${size}`}>
      {profilePic ? (
        <img src={profilePic} alt='' className='size-full rounded-full object-cover' />
      ) : (
        <span className='grid size-full place-items-center rounded-full text-[0.95em] font-semibold text-white' style={{ background: color }}>{letters}</span>
      )}
      {showOnline && online && <span className='absolute right-0 bottom-0 size-3 rounded-full border-2 border-plum bg-live' />}
    </span>
  )
}

export default Avatar
