import { adminDb } from '@/lib/firebase-admin'
import {
  COLLECTIONS,
  docToData,
  queryToData,
} from '@/lib/firestore-helpers'
import type {
  Attachment,
  Chapter,
  Course,
  MuxData,
  Purchase,
  UserProgress,
} from '@/types/lms'

interface GetChapterProps {
  userId: string
  courseId: string
  chapterId: string
}

export const getChapter = async ({
  userId,
  courseId,
  chapterId,
}: GetChapterProps) => {
  try {
    const [purchaseDoc, courseDoc, chapterDoc] = await Promise.all([
      adminDb
        .collection(COLLECTIONS.PURCHASES)
        .doc(`${userId}_${courseId}`)
        .get(),
      adminDb.collection(COLLECTIONS.COURSES).doc(courseId).get(),
      adminDb.collection(COLLECTIONS.CHAPTERS).doc(chapterId).get(),
    ])

    const purchase = docToData<Purchase>(purchaseDoc)
    const courseData = docToData<Course>(courseDoc)
    const chapter = docToData<Chapter>(chapterDoc)

    const course =
      courseData && courseData.isPublished
        ? { price: courseData.price }
        : null

    if (
      !chapter ||
      !chapter.isPublished ||
      chapter.courseId !== courseId ||
      !course
    ) {
      throw new Error('Chapter or course not found')
    }

    let muxData: MuxData | null = null
    let attachments: Attachment[] = []
    let nextChapter: Chapter | null = null

    if (purchase) {
      const attachmentsSnap = await adminDb
        .collection(COLLECTIONS.ATTACHMENTS)
        .where('courseId', '==', courseId)
        .get()

      attachments = queryToData<Attachment>(attachmentsSnap)
    }

    if (chapter.isFree || purchase) {
      const [muxDoc, chaptersSnap] = await Promise.all([
        adminDb.collection(COLLECTIONS.MUX_DATA).doc(chapterId).get(),
        adminDb
          .collection(COLLECTIONS.CHAPTERS)
          .where('courseId', '==', courseId)
          .where('isPublished', '==', true)
          .get(),
      ])

      muxData = docToData<MuxData>(muxDoc)

      const laterChapters = queryToData<Chapter>(chaptersSnap)
        .filter(c => c.position > chapter.position)
        .sort((a, b) => a.position - b.position)

      nextChapter = laterChapters[0] ?? null
    }

    const userProgressDoc = await adminDb
      .collection(COLLECTIONS.USER_PROGRESS)
      .doc(`${userId}_${chapterId}`)
      .get()

    const userProgress = docToData<UserProgress>(userProgressDoc)

    return {
      course,
      chapter,
      muxData,
      purchase,
      attachments,
      nextChapter,
      userProgress,
    }
  } catch (error) {
    console.log('[GET_CHAPTER]', error)
    return {
      course: null,
      chapter: null,
      muxData: null,
      attachments: [],
      purchase: null,
      nextChapter: null,
      userProgress: null,
    }
  }
}
