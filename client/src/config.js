// Address of the server: your computer while developing, Vercel on the live site.
const address = import.meta.env.VITE_BACKEND_URL
  || (import.meta.env.DEV ? 'http://localhost:5000' : 'https://instant-chat-back.vercel.app')

export const API_URL = address.replace(/\/$/, '') // without "/" at the end
