import { cookies } from 'next/headers'
import { adminAuth } from '@/lib/firebase-admin'

export const SESSION_COOKIE_NAME = '__session'

export interface AuthResult {
  userId: string | null
  email: string | null
}

async function verifyToken(token: string) {
  try {
    return await adminAuth.verifySessionCookie(token, true)
  } catch {
    try {
      return await adminAuth.verifyIdToken(token)
    } catch {
      return null
    }
  }
}

export async function auth(): Promise<AuthResult> {
  try {
    const cookieStore = cookies()
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value

    if (!token) {
      return { userId: null, email: null }
    }

    const decoded = await verifyToken(token)
    if (!decoded) {
      return { userId: null, email: null }
    }

    return {
      userId: decoded.uid,
      email: decoded.email ?? null,
    }
  } catch {
    return { userId: null, email: null }
  }
}

export async function currentUser() {
  const { userId } = await auth()
  if (!userId) return null

  try {
    return await adminAuth.getUser(userId)
  } catch {
    return null
  }
}
