import axios from 'axios'
import { firebaseAuth } from '@/lib/firebase'

const baseURL =
  process.env.NEXT_PUBLIC_FIREBASE_FUNCTIONS_URL?.replace(/\/$/, '') || ''

export const api = axios.create({
  baseURL,
})

api.interceptors.request.use(async config => {
  const user = firebaseAuth.currentUser
  if (user) {
    const token = await user.getIdToken()
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})
