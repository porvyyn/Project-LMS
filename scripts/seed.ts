import { FieldValue } from 'firebase-admin/firestore'
import { adminDb } from '@/lib/firebase-admin'
import { COLLECTIONS } from '@/lib/firestore-helpers'

const CATEGORIES = [
  'Computer Science',
  'Music',
  'Fitness',
  'Photography',
  'Accounting',
  'Engineering',
  'Filming',
]

async function main() {
  try {
    for (const name of CATEGORIES) {
      const existing = await adminDb
        .collection(COLLECTIONS.CATEGORIES)
        .where('name', '==', name)
        .limit(1)
        .get()

      if (existing.empty) {
        await adminDb.collection(COLLECTIONS.CATEGORIES).add({
          name,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        })
      }
    }

    console.log('Success seeding Firestore categories')
  } catch (error) {
    console.error('Error seeding the database categories', error)
    process.exit(1)
  }
}

main()
