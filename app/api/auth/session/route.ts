import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { adminAuth } from '@/lib/firebase-admin'
import { SESSION_COOKIE_NAME } from '@/lib/auth'

const FIVE_DAYS_MS = 5 * 24 * 60 * 60 * 1000

export async function POST(req: Request) {
  try {
    const { idToken } = await req.json()

    if (!idToken) {
      return new NextResponse('ID token is required', { status: 400 })
    }

    const sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn: FIVE_DAYS_MS,
    })

    cookies().set(SESSION_COOKIE_NAME, sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: FIVE_DAYS_MS / 1000,
    })

    return NextResponse.json({ status: 'ok' })
  } catch (error) {
    console.error('[AUTH_SESSION_POST]', error)
    return new NextResponse('Unauthorized', { status: 401 })
  }
}

export async function DELETE() {
  cookies().delete(SESSION_COOKIE_NAME)
  return NextResponse.json({ status: 'ok' })
}
