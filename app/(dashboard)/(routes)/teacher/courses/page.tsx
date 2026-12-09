import { redirect } from 'next/navigation'

import { auth } from '@/lib/auth'
import { adminDb } from '@/lib/firebase-admin'
import { COLLECTIONS, queryToData } from '@/lib/firestore-helpers'
import type { Course } from '@/types/lms'
import { columns } from './_components/columns'
import { DataTable } from './_components/data-table'

const CoursesPage = async () => {
  const { userId } = await auth()

  if (!userId) return redirect('/')

  const coursesSnap = await adminDb
    .collection(COLLECTIONS.COURSES)
    .where('userId', '==', userId)
    .get()

  const courses = queryToData<Course>(coursesSnap).sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )

  return (
    <div className="p-6">
      <DataTable columns={columns} data={courses} />
    </div>
  )
}

export default CoursesPage
