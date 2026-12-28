// The login token is kept in two places of the browser:
//   localStorage: stays after the browser is closed, so the user does not login again next time.
//   sessionStorage: belongs to one tab. So two tabs can be open with two different accounts.
const remembered = localStorage.getItem('token')

// A new tab starts with the last login.
if (remembered && !sessionStorage.getItem('token')) sessionStorage.setItem('token', remembered)

export const getToken = () => sessionStorage.getItem('token')

export const saveToken = (token) => {
  sessionStorage.setItem('token', token)
  localStorage.setItem('token', token)
}

export const clearToken = () => {
  sessionStorage.removeItem('token')
  localStorage.removeItem('token')
}
