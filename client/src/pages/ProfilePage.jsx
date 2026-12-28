import { useContext, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ArrowLeft, Camera } from 'lucide-react'
import { AuthContext } from '../context/AuthContext'
import { readPhoto } from '../lib/photo'
import Avatar from '../components/Avatar'

const boxLook = 'w-full rounded-xl border border-line bg-white px-4 py-3 font-normal outline-none focus:border-violet'

const ProfilePage = () => {
  const { user, updateProfile } = useContext(AuthContext)
  const [fullName, setFullName] = useState(user.fullName)
  const [bio, setBio] = useState(user.bio)
  const [photo, setPhoto] = useState('') // only when a new photo is chosen
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()

  const choosePhoto = async (event) => {
    const file = event.target.files[0]
    if (!file) return
    try {
      setPhoto(await readPhoto(file, 400))
    } catch (error) {
      toast.error(error.message)
    }
  }

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      await updateProfile({ fullName, bio, profilePic: photo })
      toast.success('Profile saved')
      navigate('/')
    } catch (error) {
      toast.error(error.message)
      setSaving(false)
    }
  }

  return (
    <main className='grid min-h-dvh place-items-center p-5'>
      <form onSubmit={save} className='grid w-full max-w-md gap-5 rounded-theirs border border-line bg-white p-6 sm:p-8'>
        <Link to='/' className='flex items-center gap-2 text-soft hover:text-ink'><ArrowLeft className='size-5' /> Back to chats</Link>
        <h1 className='text-2xl font-bold tracking-tight'>My profile</h1>

        <label className='flex cursor-pointer items-center gap-5'>
          <Avatar person={{ fullName: fullName || user.fullName, profilePic: photo || user.profilePic }} size='size-20 text-2xl' />
          <span className='flex items-center gap-2 font-medium text-violet underline underline-offset-4'><Camera className='size-5' /> Change photo</span>
          <input type='file' accept='image/*' onChange={choosePhoto} aria-label='Change photo' className='sr-only' />
        </label>

        <label className='grid gap-1.5 font-medium'>
          Name
          <input value={fullName} onChange={(event) => setFullName(event.target.value)} required maxLength={50} className={boxLook} />
        </label>
        <label className='grid gap-1.5 font-medium'>
          About me
          <textarea value={bio} onChange={(event) => setBio(event.target.value)} required maxLength={150} rows={3} className={boxLook} />
        </label>

        <button disabled={saving} className='rounded-mine bg-violet px-5 py-3.5 font-semibold text-white transition hover:brightness-110 disabled:opacity-60'>
          {saving ? 'Saving...' : 'Save profile'}
        </button>
      </form>
    </main>
  )
}

export default ProfilePage
