import { adminDb } from '@/lib/firebase-admin'
import {
  COLLECTIONS,
  docToData,
  queryToData,
} from '@/lib/firestore-helpers'
import { getProgress } from './get-progress'
import type { Category, Chapter, Course, Purchase } from '@/types/lms'

type CourseWithProgressWithCategory = Course & {
  category: Category
  chapters: Chapter[]
  progress: number | null
}

type DashboardCourses = {
  completedCourses: CourseWithProgressWithCategory[]
  coursesInProgress: CourseWithProgressWithCategory[]
}

export const getDashboardCourses = async (
  userId: string,
): Promise<DashboardCourses> => {
  try {
    const purchasesSnap = await adminDb
      .collection(COLLECTIONS.PURCHASES)
      .where('userId', '==', userId)
      .get()

    const purchases = queryToData<Purchase>(purchasesSnap).sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )

    const coursesRaw: (CourseWithProgressWithCategory | null)[] =
      await Promise.all(
      purchases.map(async purchase => {
        const courseDoc = await adminDb
          .collection(COLLECTIONS.COURSES)
          .doc(purchase.courseId)
          .get()
        const course = docToData<Course>(courseDoc)
        if (!course) return null

        const [categoryDoc, chaptersSnap, progress] = await Promise.all([
          course.categoryId
            ? adminDb
                .collection(COLLECTIONS.CATEGORIES)
                .doc(course.categoryId)
                .get()
            : Promise.resolve(null),
          adminDb
            .collection(COLLECTIONS.CHAPTERS)
            .where('courseId', '==', course.id)
            .where('isPublished', '==', true)
            .get(),
          getProgress(userId, course.id),
        ])

        const category = categoryDoc ? docToData<Category>(categoryDoc) : null
        const chapters = queryToData<Chapter>(chaptersSnap).sort(
          (a, b) => a.position - b.position,
        )

        return {
          ...course,
          category: category as Category,
          chapters,
          progress,
        }
      }),
    )

    const courses = coursesRaw.filter(
      (c): c is CourseWithProgressWithCategory => c !== null,
    )

    const completedCourses = courses.filter(course => course.progress === 100)
    const coursesInProgress = courses.filter(
      course => (course.progress ?? 0) < 100,
    )

    return {
      completedCourses,
      coursesInProgress,
    }
  } catch (error) {
    console.error('[GET_DASHBOARD_COURSES]', error)
    return {
      completedCourses: [],
      coursesInProgress: [],
    }
  }
}
