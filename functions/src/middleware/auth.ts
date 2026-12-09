import type { NextFunction, Request, Response } from 'express'
import { adminAuth } from '../lib/firebase'

export interface AuthenticatedRequest extends Request<Record<string, string>> {
  user?: {
    uid: string
    email?: string
  }
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).send('Unauthorized')
      return
    }

    const token = authHeader.slice('Bearer '.length).trim()
    const decoded = await adminAuth.verifyIdToken(token)

    req.user = {
      uid: decoded.uid,
      email: decoded.email,
    }

    next()
  } catch (error) {
    console.error('[AUTH_MIDDLEWARE]', error)
    res.status(401).send('Unauthorized')
  }
}
