import { adminDb } from '@/lib/firebase-admin'
import { COLLECTIONS, queryToData } from '@/lib/firestore-helpers'
import type { Chapter, UserProgress } from '@/types/lms'

export const getProgress = async (
  userId: string,
  courseId: string,
): Promise<number> => {
  try {
    const chaptersSnap = await adminDb
      .collection(COLLECTIONS.CHAPTERS)
      .where('courseId', '==', courseId)
      .where('isPublished', '==', true)
      .get()

    const publishedChapters = queryToData<Chapter>(chaptersSnap)
    if (publishedChapters.length === 0) {
      return 0
    }

    const publishedChapterIds = new Set(publishedChapters.map(({ id }) => id))

    const progressSnap = await adminDb
      .collection(COLLECTIONS.USER_PROGRESS)
      .where('userId', '==', userId)
      .where('isCompleted', '==', true)
      .get()

    const completedList = queryToData<UserProgress>(progressSnap)
    const validCompletedChapters = completedList.filter(item =>
      publishedChapterIds.has(item.chapterId),
    ).length

    const progressPercentage =
      (validCompletedChapters / publishedChapters.length) * 100

    return progressPercentage
  } catch (error) {
    console.error('[GET_PROGRESS]', error)
    return 0
  }
}
