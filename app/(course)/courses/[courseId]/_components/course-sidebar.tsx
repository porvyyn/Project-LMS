import { redirect } from 'next/navigation'

import { auth } from '@/lib/auth'
import { adminDb } from '@/lib/firebase-admin'
import { COLLECTIONS, docToData } from '@/lib/firestore-helpers'
import type { Chapter, Course, Purchase, UserProgress } from '@/types/lms'
import { CourseSidebarItem } from './course-sidebar-item'
import { CourseProgress } from '@/components/course-progress'

interface CourseSidebarProps {
  progressCount: number
  course: Course & {
    chapters: (Chapter & {
      userProgress: UserProgress[] | null
    })[]
  }
}

export const CourseSidebar = async ({
  course,
  progressCount,
}: CourseSidebarProps) => {
  const { userId } = await auth()

  if (!userId) return redirect('/')

  const purchaseDoc = await adminDb
    .collection(COLLECTIONS.PURCHASES)
    .doc(`${userId}_${course.id}`)
    .get()
  const purchase = docToData<Purchase>(purchaseDoc)

  return (
    <div className="flex flex-col h-full overflow-y-auto border-r shadow-sm select-none">
      <div className="flex flex-col p-8 border-b">
        <h1 className="font-semibold">{course.title}</h1>

        {purchase && (
          <div className="mt-10">
            <CourseProgress variant="success" value={progressCount} />
          </div>
        )}
      </div>

      <div className="flex flex-col w-full">
        {course.chapters.map(chapter => (
          <CourseSidebarItem
            id={chapter.id}
            key={chapter.id}
            courseId={course.id}
            label={chapter.title}
            isLocked={!chapter.isFree && !purchase}
            isCompleted={!!chapter.userProgress?.[0]?.isCompleted}
          />
        ))}
      </div>
    </div>
  )
}
