import Stripe from 'stripe'
import { Router, type Response } from 'express'

import { adminDb, COLLECTIONS, FieldValue } from '../lib/firebase'
import { getMuxVideo } from '../lib/mux'
import { getStripe } from '../lib/stripe'
import { isTeacher } from '../lib/teacher'
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth'

export const coursesRouter = Router()

coursesRouter.use(requireAuth)

async function getOwnedCourse(courseId: string, userId: string) {
  const doc = await adminDb.collection(COLLECTIONS.COURSES).doc(courseId).get()
  if (!doc.exists) return null
  const data = doc.data()
  if (!data || data.userId !== userId) return null
  return { id: doc.id, ...data } as Record<string, unknown> & {
    id: string
    userId: string
    title?: string
    description?: string
    imageUrl?: string
    categoryId?: string
    price?: number
    isPublished?: boolean
  }
}

async function unpublishCourseIfNoPublishedChapters(courseId: string) {
  const publishedChapters = await adminDb
    .collection(COLLECTIONS.CHAPTERS)
    .where('courseId', '==', courseId)
    .where('isPublished', '==', true)
    .limit(1)
    .get()

  if (publishedChapters.empty) {
    await adminDb.collection(COLLECTIONS.COURSES).doc(courseId).update({
      isPublished: false,
      updatedAt: FieldValue.serverTimestamp(),
    })
  }
}

// POST /courses
coursesRouter.post('/', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.uid
    const { title } = req.body

    if (!userId || !isTeacher(userId)) {
      res.status(401).send('Unauthorized')
      return
    }

    if (!title) {
      res.status(400).send('Title is required')
      return
    }

    const docRef = adminDb.collection(COLLECTIONS.COURSES).doc()
    const payload = {
      title,
      userId,
      description: null,
      imageUrl: null,
      price: null,
      isPublished: false,
      categoryId: null,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }

    await docRef.set(payload)
    res.json({ id: docRef.id, ...payload })
  } catch (error) {
    console.error('[COURSES_POST]', error)
    res.status(500).send('Internal server error')
  }
})

// PATCH /courses/:courseId
coursesRouter.patch(
  '/:courseId',
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid
      const { courseId } = req.params
      const values = req.body ?? {}

      if (!userId || !isTeacher(userId)) {
        res.status(401).send('Unauthorized')
        return
      }

      const course = await getOwnedCourse(courseId, userId)
      if (!course) {
        res.status(404).send('Not found')
        return
      }

      const updateData: Record<string, unknown> = {
        updatedAt: FieldValue.serverTimestamp(),
      }
      const allowedFields = [
        'title',
        'description',
        'imageUrl',
        'price',
        'categoryId',
      ]
      for (const field of allowedFields) {
        if (field in values) {
          updateData[field] = values[field]
        }
      }

      await adminDb
        .collection(COLLECTIONS.COURSES)
        .doc(courseId)
        .update(updateData)

      const updated = await adminDb
        .collection(COLLECTIONS.COURSES)
        .doc(courseId)
        .get()
      res.json({ id: updated.id, ...updated.data() })
    } catch (error) {
      console.error('[COURSE_ID_PATCH]', error)
      res.status(500).send('Internal server error')
    }
  },
)

// DELETE /courses/:courseId
coursesRouter.delete(
  '/:courseId',
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid
      const { courseId } = req.params

      if (!userId || !isTeacher(userId)) {
        res.status(401).send('Unauthorized')
        return
      }

      const course = await getOwnedCourse(courseId, userId)
      if (!course) {
        res.status(404).send('Not found')
        return
      }

      const [chaptersSnap, attachmentsSnap, purchasesSnap] = await Promise.all([
        adminDb
          .collection(COLLECTIONS.CHAPTERS)
          .where('courseId', '==', courseId)
          .get(),
        adminDb
          .collection(COLLECTIONS.ATTACHMENTS)
          .where('courseId', '==', courseId)
          .get(),
        adminDb
          .collection(COLLECTIONS.PURCHASES)
          .where('courseId', '==', courseId)
          .get(),
      ])

      const muxVideo = getMuxVideo()
      const batch = adminDb.batch()

      for (const chapterDoc of chaptersSnap.docs) {
        const muxDoc = await adminDb
          .collection(COLLECTIONS.MUX_DATA)
          .doc(chapterDoc.id)
          .get()

        if (muxDoc.exists) {
          const assetId = muxDoc.data()?.assetId as string | undefined
          if (assetId) {
            await muxVideo.Assets.del(assetId).catch(() => {})
          }
          batch.delete(muxDoc.ref)
        }

        const progressSnap = await adminDb
          .collection(COLLECTIONS.USER_PROGRESS)
          .where('chapterId', '==', chapterDoc.id)
          .get()
        for (const pDoc of progressSnap.docs) {
          batch.delete(pDoc.ref)
        }

        batch.delete(chapterDoc.ref)
      }

      for (const attDoc of attachmentsSnap.docs) {
        batch.delete(attDoc.ref)
      }

      for (const purchaseDoc of purchasesSnap.docs) {
        batch.delete(purchaseDoc.ref)
      }

      batch.delete(adminDb.collection(COLLECTIONS.COURSES).doc(courseId))
      await batch.commit()

      res.json(course)
    } catch (error) {
      console.error('[COURSE_ID_DELETE]', error)
      res.status(500).send('Internal server error')
    }
  },
)

// PATCH /courses/:courseId/publish
coursesRouter.patch(
  '/:courseId/publish',
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid
      const { courseId } = req.params

      if (!userId || !isTeacher(userId)) {
        res.status(401).send('Unauthorized')
        return
      }

      const course = await getOwnedCourse(courseId, userId)
      if (!course) {
        res.status(404).send('Not found')
        return
      }

      const chaptersSnap = await adminDb
        .collection(COLLECTIONS.CHAPTERS)
        .where('courseId', '==', courseId)
        .where('isPublished', '==', true)
        .limit(1)
        .get()

      if (
        !course.title ||
        !course.imageUrl ||
        !course.categoryId ||
        !course.description ||
        chaptersSnap.empty
      ) {
        res.status(400).send('Missing required fields')
        return
      }

      await adminDb.collection(COLLECTIONS.COURSES).doc(courseId).update({
        isPublished: true,
        updatedAt: FieldValue.serverTimestamp(),
      })

      res.json({ ...course, isPublished: true })
    } catch (error) {
      console.error('[COURSE_ID_PUBLISH]', error)
      res.status(500).send('Internal server error')
    }
  },
)

// PATCH /courses/:courseId/unpublish
coursesRouter.patch(
  '/:courseId/unpublish',
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid
      const { courseId } = req.params

      if (!userId || !isTeacher(userId)) {
        res.status(401).send('Unauthorized')
        return
      }

      const course = await getOwnedCourse(courseId, userId)
      if (!course) {
        res.status(404).send('Not found')
        return
      }

      await adminDb.collection(COLLECTIONS.COURSES).doc(courseId).update({
        isPublished: false,
        updatedAt: FieldValue.serverTimestamp(),
      })

      res.json({ ...course, isPublished: false })
    } catch (error) {
      console.error('[COURSE_ID_UNPUBLISH]', error)
      res.status(500).send('Internal server error')
    }
  },
)

// POST /courses/:courseId/attachments
coursesRouter.post(
  '/:courseId/attachments',
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid
      const { courseId } = req.params
      const { url } = req.body

      if (!userId || !isTeacher(userId)) {
        res.status(401).send('Unauthorized')
        return
      }

      if (!url) {
        res.status(400).send('File URL is required')
        return
      }

      const course = await getOwnedCourse(courseId, userId)
      if (!course) {
        res.status(401).send('Unauthorized')
        return
      }

      const rawName = decodeURIComponent(
        String(url).split('?')[0].split('/').pop() || 'attachment',
      )
      const docRef = adminDb.collection(COLLECTIONS.ATTACHMENTS).doc()
      const payload = {
        url,
        courseId,
        name: rawName,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      }

      await docRef.set(payload)
      res.json({ id: docRef.id, ...payload })
    } catch (error) {
      console.error('[COURSE_ID_ATTACHMENTS]', error)
      res.status(500).send('Internal server error')
    }
  },
)

// DELETE /courses/:courseId/attachments/:attachmentId
coursesRouter.delete(
  '/:courseId/attachments/:attachmentId',
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid
      const { courseId, attachmentId } = req.params

      if (!userId || !isTeacher(userId)) {
        res.status(401).send('Unauthorized')
        return
      }

      const course = await getOwnedCourse(courseId, userId)
      if (!course) {
        res.status(401).send('Unauthorized')
        return
      }

      const attRef = adminDb
        .collection(COLLECTIONS.ATTACHMENTS)
        .doc(attachmentId)
      const attDoc = await attRef.get()
      if (!attDoc.exists || attDoc.data()?.courseId !== courseId) {
        res.status(404).send('Not found')
        return
      }

      await attRef.delete()
      res.json({ id: attDoc.id, ...attDoc.data() })
    } catch (error) {
      console.error('[ATTACHMENT_ID_DELETE]', error)
      res.status(500).send('Internal server error')
    }
  },
)

// POST /courses/:courseId/chapters
coursesRouter.post(
  '/:courseId/chapters',
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid
      const { courseId } = req.params
      const { title } = req.body

      if (!userId || !isTeacher(userId)) {
        res.status(401).send('Unauthorized')
        return
      }

      const course = await getOwnedCourse(courseId, userId)
      if (!course) {
        res.status(401).send('Unauthorized')
        return
      }

      const existingChaptersSnap = await adminDb
        .collection(COLLECTIONS.CHAPTERS)
        .where('courseId', '==', courseId)
        .get()

      let maxPos = 0
      for (const doc of existingChaptersSnap.docs) {
        const pos = Number(doc.data().position ?? 0)
        if (pos > maxPos) maxPos = pos
      }

      const docRef = adminDb.collection(COLLECTIONS.CHAPTERS).doc()
      const payload = {
        title,
        courseId,
        description: null,
        videoUrl: null,
        position: maxPos + 1,
        isPublished: false,
        isFree: false,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      }

      await docRef.set(payload)
      res.json({ id: docRef.id, ...payload })
    } catch (error) {
      console.error('[CHAPTERS_POST]', error)
      res.status(500).send('Internal server error')
    }
  },
)

// PUT /courses/:courseId/chapters/reorder
coursesRouter.put(
  '/:courseId/chapters/reorder',
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid
      const { courseId } = req.params
      const { list } = req.body as { list: { id: string; position: number }[] }

      if (!userId || !isTeacher(userId)) {
        res.status(401).send('Unauthorized')
        return
      }

      const course = await getOwnedCourse(courseId, userId)
      if (!course) {
        res.status(401).send('Unauthorized')
        return
      }

      const batch = adminDb.batch()
      for (const item of list) {
        const ref = adminDb.collection(COLLECTIONS.CHAPTERS).doc(item.id)
        batch.update(ref, {
          position: item.position,
          updatedAt: FieldValue.serverTimestamp(),
        })
      }
      await batch.commit()

      res.status(200).send('Success')
    } catch (error) {
      console.error('[CHAPTERS_REORDER]', error)
      res.status(500).send('Internal server error')
    }
  },
)

// DELETE /courses/:courseId/chapters/:chapterId
coursesRouter.delete(
  '/:courseId/chapters/:chapterId',
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid
      const { courseId, chapterId } = req.params

      if (!userId || !isTeacher(userId)) {
        res.status(401).send('Unauthorized')
        return
      }

      const course = await getOwnedCourse(courseId, userId)
      if (!course) {
        res.status(401).send('Unauthorized')
        return
      }

      const chapterRef = adminDb.collection(COLLECTIONS.CHAPTERS).doc(chapterId)
      const chapterDoc = await chapterRef.get()

      if (!chapterDoc.exists || chapterDoc.data()?.courseId !== courseId) {
        res.status(404).send('Not found')
        return
      }

      const chapterData = chapterDoc.data()!
      if (chapterData.videoUrl) {
        const muxDoc = await adminDb
          .collection(COLLECTIONS.MUX_DATA)
          .doc(chapterId)
          .get()
        if (muxDoc.exists) {
          const assetId = muxDoc.data()?.assetId as string | undefined
          if (assetId) {
            const muxVideo = getMuxVideo()
            await muxVideo.Assets.del(assetId).catch(() => {})
          }
          await muxDoc.ref.delete()
        }
      }

      await chapterRef.delete()
      await unpublishCourseIfNoPublishedChapters(courseId)

      res.json({ id: chapterDoc.id, ...chapterData })
    } catch (error) {
      console.error('[CHAPTER_ID_DELETE]', error)
      res.status(500).send('Internal server error')
    }
  },
)

// PATCH /courses/:courseId/chapters/:chapterId
coursesRouter.patch(
  '/:courseId/chapters/:chapterId',
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid
      const { courseId, chapterId } = req.params
      const { isPublished: _ignored, ...values } = req.body ?? {}

      if (!userId || !isTeacher(userId)) {
        res.status(401).send('Unauthorized')
        return
      }

      const course = await getOwnedCourse(courseId, userId)
      if (!course) {
        res.status(401).send('Unauthorized')
        return
      }

      const chapterRef = adminDb.collection(COLLECTIONS.CHAPTERS).doc(chapterId)
      const chapterDoc = await chapterRef.get()
      if (!chapterDoc.exists || chapterDoc.data()?.courseId !== courseId) {
        res.status(404).send('Not found')
        return
      }

      const updateData: Record<string, unknown> = {
        updatedAt: FieldValue.serverTimestamp(),
      }
      const allowedFields = ['title', 'description', 'videoUrl', 'isFree']
      for (const field of allowedFields) {
        if (field in values) {
          updateData[field] = values[field]
        }
      }

      await chapterRef.update(updateData)

      if (values.videoUrl) {
        const muxVideo = getMuxVideo()
        const muxRef = adminDb.collection(COLLECTIONS.MUX_DATA).doc(chapterId)
        const existingMux = await muxRef.get()

        if (existingMux.exists) {
          const oldAssetId = existingMux.data()?.assetId as string | undefined
          if (oldAssetId) {
            await muxVideo.Assets.del(oldAssetId).catch(() => {})
          }
          await muxRef.delete()
        }

        const asset = await muxVideo.Assets.create({
          test: false,
          input: values.videoUrl,
          playback_policy: 'public',
        })

        await muxRef.set({
          chapterId,
          assetId: asset.id,
          playbackId: asset.playback_ids?.[0]?.id ?? null,
        })
      }

      const updated = await chapterRef.get()
      res.json({ id: updated.id, ...updated.data() })
    } catch (error) {
      console.error('[CHAPTER_ID_PATCH]', error)
      res.status(500).send('Internal server error')
    }
  },
)

// PATCH /courses/:courseId/chapters/:chapterId/publish
coursesRouter.patch(
  '/:courseId/chapters/:chapterId/publish',
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid
      const { courseId, chapterId } = req.params

      if (!userId || !isTeacher(userId)) {
        res.status(401).send('Unauthorized')
        return
      }

      const course = await getOwnedCourse(courseId, userId)
      if (!course) {
        res.status(401).send('Unauthorized')
        return
      }

      const chapterRef = adminDb.collection(COLLECTIONS.CHAPTERS).doc(chapterId)
      const [chapterDoc, muxDoc] = await Promise.all([
        chapterRef.get(),
        adminDb.collection(COLLECTIONS.MUX_DATA).doc(chapterId).get(),
      ])

      const chapter = chapterDoc.data()
      if (
        !chapterDoc.exists ||
        !chapter ||
        chapter.courseId !== courseId ||
        !muxDoc.exists ||
        !chapter.title ||
        !chapter.videoUrl ||
        !chapter.description
      ) {
        res.status(400).send('Missing required fields')
        return
      }

      await chapterRef.update({
        isPublished: true,
        updatedAt: FieldValue.serverTimestamp(),
      })

      res.json({ id: chapterDoc.id, ...chapter, isPublished: true })
    } catch (error) {
      console.error('[CHAPTER_PUBLISH]', error)
      res.status(500).send('Internal server error')
    }
  },
)

// PATCH /courses/:courseId/chapters/:chapterId/unpublish
coursesRouter.patch(
  '/:courseId/chapters/:chapterId/unpublish',
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid
      const { courseId, chapterId } = req.params

      if (!userId || !isTeacher(userId)) {
        res.status(401).send('Unauthorized')
        return
      }

      const course = await getOwnedCourse(courseId, userId)
      if (!course) {
        res.status(401).send('Unauthorized')
        return
      }

      const chapterRef = adminDb.collection(COLLECTIONS.CHAPTERS).doc(chapterId)
      const chapterDoc = await chapterRef.get()
      if (!chapterDoc.exists || chapterDoc.data()?.courseId !== courseId) {
        res.status(404).send('Not found')
        return
      }

      await chapterRef.update({
        isPublished: false,
        updatedAt: FieldValue.serverTimestamp(),
      })

      await unpublishCourseIfNoPublishedChapters(courseId)

      res.json({ id: chapterDoc.id, ...chapterDoc.data(), isPublished: false })
    } catch (error) {
      console.error('[CHAPTER_UNPUBLISH]', error)
      res.status(500).send('Internal server error')
    }
  },
)

// PUT /courses/:courseId/chapters/:chapterId/progress
coursesRouter.put(
  '/:courseId/chapters/:chapterId/progress',
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid
      const { chapterId } = req.params
      const { isCompleted } = req.body

      if (!userId) {
        res.status(401).send('Unauthorized')
        return
      }

      const progressId = `${userId}_${chapterId}`
      const progressRef = adminDb
        .collection(COLLECTIONS.USER_PROGRESS)
        .doc(progressId)
      const existing = await progressRef.get()

      const payload = {
        userId,
        chapterId,
        isCompleted: Boolean(isCompleted),
        updatedAt: FieldValue.serverTimestamp(),
        ...(existing.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
      }

      await progressRef.set(payload, { merge: true })
      res.json({ id: progressId, ...payload })
    } catch (error) {
      console.error('[CHAPTER_PROGRESS_PUT]', error)
      res.status(500).send('Internal server error')
    }
  },
)

// POST /courses/:courseId/checkout
coursesRouter.post(
  '/:courseId/checkout',
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.user?.uid
      const email = req.user?.email
      const { courseId } = req.params

      if (!userId || !email) {
        res.status(401).send('Unauthorized')
        return
      }

      const courseDoc = await adminDb
        .collection(COLLECTIONS.COURSES)
        .doc(courseId)
        .get()
      const course = courseDoc.data()

      if (!courseDoc.exists || !course || !course.isPublished) {
        res.status(404).send('Not Found')
        return
      }

      const purchaseDoc = await adminDb
        .collection(COLLECTIONS.PURCHASES)
        .doc(`${userId}_${courseId}`)
        .get()

      if (purchaseDoc.exists) {
        res.status(400).send('Already purchased')
        return
      }

      const stripe = getStripe()

      const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: Math.round((course.price ?? 0) * 100),
            product_data: {
              name: course.title,
              description: course.description || undefined,
            },
          },
        },
      ]

      const customerRef = adminDb
        .collection(COLLECTIONS.STRIPE_CUSTOMERS)
        .doc(userId)
      const customerDoc = await customerRef.get()

      let stripeCustomerId = customerDoc.data()?.stripeCustomerId as
        | string
        | undefined

      if (!stripeCustomerId) {
        const customer = await stripe.customers.create({ email })
        stripeCustomerId = customer.id
        await customerRef.set({
          userId,
          stripeCustomerId,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        })
      }

      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL ||
        process.env.APP_URL ||
        'http://localhost:3000'

      const session = await stripe.checkout.sessions.create({
        line_items: lineItems,
        mode: 'payment',
        payment_method_types: ['card'],
        customer: stripeCustomerId,
        cancel_url: `${appUrl}/courses/${courseId}?canceled=1`,
        success_url: `${appUrl}/courses/${courseId}?success=1`,
        metadata: {
          userId,
          courseId,
        },
      })

      res.json({ url: session.url })
    } catch (error) {
      console.error('[COURSE_ID_CHECKOUT]', error)
      res.status(500).send('Internal Server Error')
    }
  },
)
