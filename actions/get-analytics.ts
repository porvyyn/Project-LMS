import { adminDb } from '@/lib/firebase-admin'
import { COLLECTIONS, queryToData } from '@/lib/firestore-helpers'
import type { Course, Purchase } from '@/types/lms'

type PurchaseWithCourse = Purchase & {
  course: Course
}

const groupByCourse = (purchases: PurchaseWithCourse[]) => {
  const grouped: {
    [courseTitle: string]: number
  } = {}

  purchases.forEach(purchase => {
    const courseTitle = purchase.course.title

    if (!grouped[courseTitle]) {
      grouped[courseTitle] = 0
    }

    grouped[courseTitle] += purchase.course.price ?? 0
  })

  return grouped
}

export const getAnalytics = async (userId: string) => {
  try {
    const coursesSnap = await adminDb
      .collection(COLLECTIONS.COURSES)
      .where('userId', '==', userId)
      .get()

    const courses = queryToData<Course>(coursesSnap)
    const courseMap = new Map(courses.map(c => [c.id, c]))

    const purchasesList: PurchaseWithCourse[] = []

    await Promise.all(
      courses.map(async course => {
        const purchasesSnap = await adminDb
          .collection(COLLECTIONS.PURCHASES)
          .where('courseId', '==', course.id)
          .get()

        const coursePurchases = queryToData<Purchase>(purchasesSnap)
        for (const purchase of coursePurchases) {
          const matchedCourse = courseMap.get(purchase.courseId)
          if (matchedCourse) {
            purchasesList.push({
              ...purchase,
              course: matchedCourse,
            })
          }
        }
      }),
    )

    const groupedEarnings = groupByCourse(purchasesList)
    const data = Object.entries(groupedEarnings).map(
      ([courseTitle, total]) => ({
        total,
        name: courseTitle,
      }),
    )

    const totalRevenue = data.reduce((acc, curr) => acc + curr.total, 0)
    const totalSales = purchasesList.length

    return {
      data,
      totalSales,
      totalRevenue,
    }
  } catch (error) {
    console.error('[GET_ANALYTICS]', error)
    return {
      data: [],
      totalSales: 0,
      totalRevenue: 0,
    }
  }
}
