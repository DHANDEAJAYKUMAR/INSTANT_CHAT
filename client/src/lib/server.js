import axios from 'axios'
import { API_URL } from '../config'
import { getToken } from './token'

// Sends one request to our Express server, with the login token.
export const callServer = async (method, path, data) => {
  try {
    const headers = getToken() ? { Authorization: `Bearer ${getToken()}` } : {}
    const response = await axios({ method, url: API_URL + path, data, headers, timeout: 30 * 1000 })
    return response.data
  } catch (error) {
    // Our server always sends a clear message. If there is no answer at all, say that.
    const message = error.response?.data?.message || 'The server is not answering. Check your internet and try again.'
    throw Object.assign(new Error(message), { status: error.response?.status })
  }
}
