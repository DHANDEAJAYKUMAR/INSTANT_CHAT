import { useContext, useState } from 'react'
import { AuthContext } from '../context/AuthContext'
import Logo from '../components/Logo'
import SampleChat from '../components/SampleChat'

const boxLook = 'w-full rounded-xl border border-line bg-white px-4 py-3 font-normal outline-none focus:border-violet'

const LoginPage = () => {
  const { enter } = useContext(AuthContext)
  const [isNew, setIsNew] = useState(false)
  const [details, setDetails] = useState({ fullName: '', email: '', password: '' })
  const [busy, setBusy] = useState('') // which button is working now
  const [error, setError] = useState('')

  const change = (event) => setDetails({ ...details, [event.target.name]: event.target.value })

  const go = async (way) => {
    setBusy(way)
    setError('')
    try {
      await enter(way, way === 'demo' ? {} : details)
    } catch (problem) {
      setError(problem.message)
      setBusy('')
    }
  }

  const submit = (event) => {
    event.preventDefault()
    go(isNew ? 'signup' : 'login')
  }

  const switchForm = (value) => {
    setIsNew(value)
    setError('')
  }

  return (
    <main className='grid min-h-dvh lg:grid-cols-[1.15fr_1fr]'>
      <section className='flex flex-col bg-plum px-6 pt-6 pb-8 text-white sm:px-12 lg:p-14'>
        <Logo big />
        <div className='my-auto w-full max-w-xl max-lg:pt-8'>
          <h1 className='text-3xl leading-[1.12] font-bold tracking-[-0.025em] text-balance sm:text-5xl'>
            Messages arrive the moment you send them
          </h1>
          <p className='mt-4 max-w-md text-lg text-white/75'>One-to-one chat with photos, online status and unread count. No page refresh.</p>
          <div className='mt-10 max-w-md max-lg:hidden'><SampleChat /></div>
        </div>
      </section>

      <section className='flex items-center justify-center px-5 py-9 sm:px-12'>
        <div className='w-full max-w-md'>
          <div className='rounded-theirs border-2 border-violet bg-white p-5'>
            <p className='text-lg font-semibold'>Just want to try it?</p>
            <p className='mt-1 text-soft'>Enter as a guest. A bot will answer you, so you can test it alone.</p>
            <button onClick={() => go('demo')} disabled={busy !== ''} className='mt-4 w-full rounded-mine bg-violet px-5 py-3 font-semibold text-white transition hover:brightness-110 disabled:opacity-60'>
              {busy === 'demo' ? 'Opening the demo...' : 'Try demo'}
            </button>
          </div>

          <div className='mt-9 mb-5 flex gap-6 border-b border-line text-lg'>
            {[['Login', false], ['Create account', true]].map(([name, value]) => (
              <button key={name} onClick={() => switchForm(value)} aria-pressed={isNew === value} className='-mb-px border-b-3 border-transparent pb-2.5 text-soft aria-pressed:border-violet aria-pressed:font-semibold aria-pressed:text-ink'>
                {name}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className='grid gap-4'>
            {isNew && (
              <label className='grid gap-1.5 font-medium'>
                Your name
                <input name='fullName' value={details.fullName} onChange={change} required maxLength={50} autoComplete='name' className={boxLook} />
              </label>
            )}
            <label className='grid gap-1.5 font-medium'>
              Email
              <input name='email' type='email' value={details.email} onChange={change} required maxLength={100} autoComplete='email' className={boxLook} />
            </label>
            <label className='grid gap-1.5 font-medium'>
              Password
              <input name='password' type='password' value={details.password} onChange={change} required minLength={isNew ? 6 : undefined} autoComplete={isNew ? 'new-password' : 'current-password'} className={boxLook} />
              {isNew && <span className='text-sm font-normal text-soft'>At least 6 letters. It is saved only as a bcrypt hash.</span>}
            </label>

            {error && <p role='alert' className='rounded-xl bg-[#fdecec] px-4 py-3 text-[#a11b1b]'>{error}</p>}

            <button disabled={busy !== ''} className='rounded-mine bg-plum px-5 py-3.5 font-semibold text-white transition hover:bg-plum-soft disabled:opacity-60'>
              {busy === 'login' || busy === 'signup' ? 'Please wait...' : isNew ? 'Create account' : 'Login'}
            </button>
          </form>
        </div>
      </section>
    </main>
  )
}

export default LoginPage
