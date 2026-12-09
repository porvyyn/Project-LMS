import type {
  DocumentData,
  DocumentSnapshot,
  QuerySnapshot,
  Timestamp,
} from 'firebase-admin/firestore'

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

function convertValue(value: unknown): unknown {
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate()
  }
  if (Array.isArray(value)) {
    return value.map(convertValue)
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) {
      out[k] = convertValue(v)
    }
    return out
  }
  return value
}

export function docToData<T>(doc: DocumentSnapshot<DocumentData>): T | null {
  if (!doc.exists) return null
  const raw = doc.data()
  if (!raw) return null
  return {
    id: doc.id,
    ...(convertValue(raw) as Record<string, unknown>),
  } as T
}

export function queryToData<T>(snapshot: QuerySnapshot<DocumentData>): T[] {
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...(convertValue(doc.data()) as Record<string, unknown>),
  })) as T[]
}
