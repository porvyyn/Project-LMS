'use client'

import {
  User,
  onIdTokenChanged,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'

import { firebaseAuth } from '@/lib/firebase'

interface AuthContextValue {
  user: User | null
  userId: string | null
  isLoaded: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  userId: null,
  isLoaded: false,
  signOut: async () => {},
})

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const hadUserRef = useRef(false)

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(firebaseAuth, async currentUser => {
      setUser(currentUser)

      try {
        if (currentUser) {
          hadUserRef.current = true
          const idToken = await currentUser.getIdToken()
          await fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken }),
          })
        } else if (hadUserRef.current) {
          hadUserRef.current = false
          await fetch('/api/auth/session', { method: 'DELETE' })
        }
      } catch (error) {
        console.error('[AUTH_SESSION_SYNC]', error)
      } finally {
        setIsLoaded(true)
      }
    })

    return () => unsubscribe()
  }, [])

  const signOut = useCallback(async () => {
    await firebaseSignOut(firebaseAuth)
    await fetch('/api/auth/session', { method: 'DELETE' })
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        userId: user?.uid ?? null,
        isLoaded,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
