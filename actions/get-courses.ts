import { adminDb } from '@/lib/firebase-admin'
import { COLLECTIONS, queryToData } from '@/lib/firestore-helpers'
import { getProgress } from '@/actions/get-progress'
import type { Category, Chapter, Course, Purchase } from '@/types/lms'

type CourseWithProgressWithCategory = Course & {
  progress: number | null
  category: Category | null
  chapters: {
    id: string
  }[]
}

type GetCourses = {
  userId: string
  title?: string
  categoryId?: string
}

export const getCourses = async ({
  title,
  userId,
  categoryId,
}: GetCourses): Promise<CourseWithProgressWithCategory[]> => {
  try {
    let coursesQuery = adminDb
      .collection(COLLECTIONS.COURSES)
      .where('isPublished', '==', true)

    if (categoryId) {
      coursesQuery = coursesQuery.where('categoryId', '==', categoryId)
    }

    const [coursesSnap, categoriesSnap, purchasesSnap] = await Promise.all([
      coursesQuery.get(),
      adminDb.collection(COLLECTIONS.CATEGORIES).get(),
      adminDb
        .collection(COLLECTIONS.PURCHASES)
        .where('userId', '==', userId)
        .get(),
    ])

    let courses = queryToData<Course>(coursesSnap)

    if (title) {
      const searchLower = title.toLowerCase()
      courses = courses.filter(c =>
        c.title?.toLowerCase().includes(searchLower),
      )
    }

    courses.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )

    const categories = queryToData<Category>(categoriesSnap)
    const categoryMap = new Map(categories.map(cat => [cat.id, cat]))

    const purchases = queryToData<Purchase>(purchasesSnap)
    const purchasedCourseIds = new Set(purchases.map(p => p.courseId))

    const coursesWithProgress: CourseWithProgressWithCategory[] =
      await Promise.all(
        courses.map(async course => {
          const chaptersSnap = await adminDb
            .collection(COLLECTIONS.CHAPTERS)
            .where('courseId', '==', course.id)
            .where('isPublished', '==', true)
            .get()

          const chapters = chaptersSnap.docs.map(doc => ({ id: doc.id }))
          const category = course.categoryId
            ? categoryMap.get(course.categoryId) ?? null
            : null

          if (!purchasedCourseIds.has(course.id)) {
            return {
              ...course,
              category,
              chapters,
              progress: null,
            }
          }

          const progressPercentage = await getProgress(userId, course.id)

          return {
            ...course,
            category,
            chapters,
            progress: progressPercentage,
          }
        }),
      )

    return coursesWithProgress
  } catch (error) {
    console.error('[GET_COURSES]', error)
    return []
  }
}
