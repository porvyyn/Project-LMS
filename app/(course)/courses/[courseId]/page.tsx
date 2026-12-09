import { redirect } from 'next/navigation'

import { adminDb } from '@/lib/firebase-admin'
import { COLLECTIONS, docToData, queryToData } from '@/lib/firestore-helpers'
import type { Chapter, Course } from '@/types/lms'

export default async function CourseIdPage({
  params,
}: {
  params: {
    courseId: string
  }
}) {
  const courseDoc = await adminDb
    .collection(COLLECTIONS.COURSES)
    .doc(params.courseId)
    .get()
  const course = docToData<Course>(courseDoc)

  if (!course) {
    return redirect('/')
  }

  const chaptersSnap = await adminDb
    .collection(COLLECTIONS.CHAPTERS)
    .where('courseId', '==', params.courseId)
    .where('isPublished', '==', true)
    .get()

  const chapters = queryToData<Chapter>(chaptersSnap).sort(
    (a, b) => a.position - b.position,
  )

  if (!chapters.length) {
    return redirect('/')
  }

  return redirect(`/courses/${course.id}/chapters/${chapters[0].id}`)
}
