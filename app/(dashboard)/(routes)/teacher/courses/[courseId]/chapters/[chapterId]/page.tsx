import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, Eye, LayoutDashboard, Video } from 'lucide-react'

import { auth } from '@/lib/auth'
import { adminDb } from '@/lib/firebase-admin'
import { COLLECTIONS, docToData } from '@/lib/firestore-helpers'
import type { Chapter, Course, MuxData } from '@/types/lms'
import { Banner } from '@/components/banner'
import { IconBadge } from '@/components/icon-badge'
import { ChapterActions } from './_components/chapter-actions'
import { ChapterTitleForm } from './_components/chapter-title-form'
import { ChapterVideoForm } from './_components/chapter-video-form'
import { ChapterAccessForm } from './_components/chapter-access-form'
import { ChapterDescriptionForm } from './_components/chapter-description-form'

const ChapterIdPage = async ({
  params,
}: {
  params: {
    courseId: string
    chapterId: string
  }
}) => {
  const { userId } = await auth()

  if (!userId) {
    return redirect('/')
  }

  const [chapterDoc, courseDoc, muxDoc] = await Promise.all([
    adminDb.collection(COLLECTIONS.CHAPTERS).doc(params.chapterId).get(),
    adminDb.collection(COLLECTIONS.COURSES).doc(params.courseId).get(),
    adminDb.collection(COLLECTIONS.MUX_DATA).doc(params.chapterId).get(),
  ])

  const chapterData = docToData<Chapter>(chapterDoc)
  const courseData = docToData<Course>(courseDoc)
  const muxData = docToData<MuxData>(muxDoc)

  if (
    !chapterData ||
    chapterData.courseId !== params.courseId ||
    !courseData ||
    courseData.userId !== userId
  ) {
    return redirect('/')
  }

  const chapter = {
    ...chapterData,
    muxData,
    course: {
      userId: courseData.userId,
    },
  }

  const requiredFields = [chapter.title, chapter.description, chapter.videoUrl]

  const totalFields = requiredFields.length
  const completedFields = requiredFields.filter(Boolean).length
  const completionText = `(${completedFields}/${totalFields})`

  const isCompleted = requiredFields.every(Boolean)

  return (
    <>
      {!chapter.isPublished && (
        <Banner
          variant="warning"
          label="This chapter is unpublished. It will not be visible in the course."
        />
      )}

      <div className="p-6">
        <div className="flex items-center justify-between">
          <div className="w-full">
            <Link
              href={`/teacher/courses/${params.courseId}`}
              className="flex items-center mb-6 text-sm transition hover:opacity-75"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to course setup
            </Link>

            <div className="flex items-center justify-between w-full">
              <div className="flex flex-col gap-y-2">
                <h1 className="text-2xl font-medium">Chapter Creation</h1>

                <span className="text-sm text-slate-700">
                  Complete all field {completionText}
                </span>
              </div>

              <ChapterActions
                disabled={!isCompleted}
                courseId={params.courseId}
                chapterId={params.chapterId}
                isPublished={chapter.isPublished}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 mt-16 md:grid-cols-2">
          <div className="space-y-6">
            <div className="flex items-center gap-x-2">
              <IconBadge icon={LayoutDashboard} />

              <h2 className="text-xl">Customize your chapter</h2>
            </div>

            <ChapterTitleForm
              initialData={chapter}
              courseId={params.courseId}
              chapterId={params.chapterId}
            />

            <ChapterDescriptionForm
              initialData={chapter}
              courseId={params.courseId}
              chapterId={params.chapterId}
            />

            <div>
              <div className="flex items-center gap-x-2">
                <IconBadge icon={Eye} />
                <h2 className="text-xl">Access Settings</h2>
              </div>

              <ChapterAccessForm
                initialData={chapter}
                courseId={params.courseId}
                chapterId={params.chapterId}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-x-2">
              <IconBadge icon={Video} />
              <h2 className="text-xl">Add a video</h2>
            </div>

            <ChapterVideoForm
              initialData={chapter}
              courseId={params.courseId}
              chapterId={params.chapterId}
            />
          </div>
        </div>
      </div>
    </>
  )
}

export default ChapterIdPage
