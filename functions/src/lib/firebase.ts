import { getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

if (getApps().length === 0) {
  initializeApp()
}

export const adminAuth = getAuth()
export const adminDb = getFirestore()
export { FieldValue }

export const COLLECTIONS = {
  CATEGORIES: 'categories',
  COURSES: 'courses',
  ATTACHMENTS: 'attachments',
  CHAPTERS: 'chapters',
  MUX_DATA: 'muxData',
  USER_PROGRESS: 'userProgress',
  PURCHASES: 'purchases',
  STRIPE_CUSTOMERS: 'stripeCustomers',
} as const
