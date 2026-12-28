// The login token is kept in the browser, so the user does not login again after a refresh.
//   Members: localStorage, it stays after the browser is closed.
//   Demo guests: sessionStorage, it belongs to one tab. So two tabs can be two different guests.
export const getToken = () => sessionStorage.getItem('token') || localStorage.getItem('token')

export const saveToken = (token, isGuest) => (isGuest ? sessionStorage : localStorage).setItem('token', token)

export const clearToken = () => {
  const storage = sessionStorage.getItem('token') ? sessionStorage : localStorage
  storage.removeItem('token')
}
