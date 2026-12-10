'use client'

import * as z from 'zod'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { useForm } from 'react-hook-form'
import { useRouter } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, Pencil, PlusCircle, Video } from 'lucide-react'

import { api } from '@/lib/api'
import type { Chapter } from '@/types/lms'
import { getYouTubeEmbedUrl, isValidYouTubeUrl } from '@/lib/youtube'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form'

interface ChapterVideoFormProps {
  courseId: string
  chapterId: string
  initialData: Chapter
}

const formSchema = z.object({
  videoUrl: z
    .string()
    .trim()
    .min(1, 'YouTube URL is required')
    .refine(isValidYouTubeUrl, {
      message:
        'Please enter a valid YouTube URL (youtube.com/watch?v=..., youtu.be/..., or youtube.com/embed/...)',
    }),
})

export const ChapterVideoForm = ({
  courseId,
  chapterId,
  initialData,
}: ChapterVideoFormProps) => {
  const router = useRouter()

  const [isEditing, setIsEditing] = useState(false)

  const toggleEdit = () => setIsEditing(prev => !prev)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    mode: 'onChange',
    defaultValues: {
      videoUrl: initialData.videoUrl || '',
    },
  })

  const { isSubmitting, isValid } = form.formState
  const watchedVideoUrl = form.watch('videoUrl')

  const savedEmbedUrl = getYouTubeEmbedUrl(initialData.videoUrl)
  const previewEmbedUrl = getYouTubeEmbedUrl(watchedVideoUrl)

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      await api.patch(
        `/courses/${courseId}/chapters/${chapterId}`,
        values,
      )
      toast.success('Chapter updated')
      toggleEdit()
      router.refresh()
    } catch (error) {
      toast.error('Something went wrong')
    }
  }

  return (
    <div className="relative p-4 mt-6 border rounded-md bg-slate-100">
      {isSubmitting && (
        <div className="absolute top-0 right-0 z-10 flex items-center justify-center w-full h-full rounded-md bg-slate-500/20">
          <Loader2 className="w-6 h-6 animate-spin text-sky-700" />
        </div>
      )}

      <div className="flex items-center justify-between font-medium">
        <span>Chapter video</span>

        <Button variant="ghost" onClick={toggleEdit}>
          {isEditing && <>Cancel</>}

          {!isEditing && !initialData.videoUrl && (
            <>
              <PlusCircle className="w-4 h-4 mr-2" />
              Add a video
            </>
          )}

          {!isEditing && initialData.videoUrl && (
            <>
              <Pencil className="w-4 h-4 mr-2" />
              Edit video
            </>
          )}
        </Button>
      </div>

      {!isEditing &&
        (!initialData.videoUrl ? (
          <div className="flex items-center justify-center mt-2 rounded-md h-60 bg-slate-200">
            <Video className="w-10 h-10 text-slate-500" />
          </div>
        ) : savedEmbedUrl ? (
          <div className="relative w-full mt-2 aspect-video">
            <iframe
              src={savedEmbedUrl}
              title={initialData.title || 'Chapter video preview'}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0 rounded-md"
            />
          </div>
        ) : (
          <div className="flex items-center justify-center p-4 mt-2 text-sm text-center rounded-md h-60 bg-slate-200 text-slate-600">
            Invalid YouTube URL. Click &quot;Edit video&quot; to update the link.
          </div>
        ))}

      {isEditing && (
        <Form {...form}>
          <form
            className="mt-4 space-y-4"
            onSubmit={form.handleSubmit(onSubmit)}
          >
            <FormField
              name="videoUrl"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input
                      disabled={isSubmitting}
                      placeholder="https://www.youtube.com/watch?v=..."
                      {...field}
                    />
                  </FormControl>

                  <FormMessage />
                </FormItem>
              )}
            />

            {previewEmbedUrl && (
              <div className="relative w-full aspect-video">
                <iframe
                  src={previewEmbedUrl}
                  title={initialData.title || 'YouTube video preview'}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="w-full h-full border-0 rounded-md"
                />
              </div>
            )}

            <div className="text-xs text-muted-foreground">
              Paste a YouTube link (youtube.com/watch?v=..., youtu.be/..., or
              youtube.com/embed/...).
            </div>

            <div className="flex items-center gap-x-2">
              <Button disabled={isSubmitting || !isValid} type="submit">
                Save
              </Button>
            </div>
          </form>
        </Form>
      )}

      {initialData.videoUrl && !isEditing && (
        <div className="mt-2 text-xs break-all text-muted-foreground">
          {initialData.videoUrl}
        </div>
      )}
    </div>
  )
}
