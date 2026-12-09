import { redirect } from 'next/navigation'

import { auth } from '@/lib/auth'
import { adminDb } from '@/lib/firebase-admin'
import { COLLECTIONS, docToData, queryToData } from '@/lib/firestore-helpers'
import { getProgress } from '@/actions/get-progress'
import type { Chapter, Course, UserProgress } from '@/types/lms'
import { CourseNavbar } from './_components/course-navbar'
import { CourseSidebar } from './_components/course-sidebar'

export default async function CourseLayout({
  params,
  children,
}: {
  children: React.ReactNode
  params: { courseId: string }
}) {
  const { userId } = await auth()

  if (!userId) return redirect('/')

  const courseDoc = await adminDb
    .collection(COLLECTIONS.COURSES)
    .doc(params.courseId)
    .get()
  const courseData = docToData<Course>(courseDoc)

  if (!courseData) return redirect('/')

  const chaptersSnap = await adminDb
    .collection(COLLECTIONS.CHAPTERS)
    .where('courseId', '==', params.courseId)
    .where('isPublished', '==', true)
    .get()

  const chapters = queryToData<Chapter>(chaptersSnap).sort(
    (a, b) => a.position - b.position,
  )

  const chaptersWithProgress = await Promise.all(
    chapters.map(async chapter => {
      const progressDoc = await adminDb
        .collection(COLLECTIONS.USER_PROGRESS)
        .doc(`${userId}_${chapter.id}`)
        .get()
      const progress = docToData<UserProgress>(progressDoc)
      return {
        ...chapter,
        userProgress: progress ? [progress] : [],
      }
    }),
  )

  const course = {
    ...courseData,
    chapters: chaptersWithProgress,
  }

  const progressCount = await getProgress(userId, course.id)

  return (
    <div className="h-full">
      <div className="h-[80px] md:pl-80 fixed inset-y-0 w-full z-50">
        <CourseNavbar course={course} progressCount={progressCount} />
      </div>

      <div className="fixed inset-y-0 z-50 flex-col hidden h-full md:flex w-80">
        <CourseSidebar course={course} progressCount={progressCount} />
      </div>

      <main className="h-full md:pl-80 pt-[80px]">{children}</main>
    </div>
  )
}
