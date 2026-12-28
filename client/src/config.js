// Address of the server.
// On your computer: the address in client/.env, or http://localhost:5000 when there is no .env.
// On the live site: always this Vercel server, because it is the one connected to the database.
const LIVE_SERVER = 'https://instant-chat-back.vercel.app'

const address = import.meta.env.DEV
  ? import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000'
  : LIVE_SERVER

export const API_URL = address.replace(/\/$/, '') // without "/" at the end
