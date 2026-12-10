'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'react-hot-toast'
import { useRouter } from 'next/navigation'
import { Loader2, Lock, VideoOff } from 'lucide-react'

import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { extractYouTubeVideoId } from '@/lib/youtube'
import { useConfettiStore } from '@/hooks/use-confetti-store'

interface VideoPlayerProps {
  title: string
  courseId: string
  isLocked: boolean
  chapterId: string
  videoUrl?: string | null
  completeOnEnd: boolean
  nextChapterId?: string
}

export const VideoPlayer = ({
  title,
  isLocked,
  courseId,
  chapterId,
  videoUrl,
  completeOnEnd,
  nextChapterId,
}: VideoPlayerProps) => {
  const router = useRouter()
  const { onOpen } = useConfettiStore()
  const [isReady, setIsReady] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const hasEndedRef = useRef(false)

  const videoId = !isLocked ? extractYouTubeVideoId(videoUrl) : null
  const embedSrc = videoId
    ? `https://www.youtube.com/embed/${videoId}?enablejsapi=1&rel=0`
    : null

  useEffect(() => {
    setIsReady(false)
    hasEndedRef.current = false
  }, [chapterId, videoId])

  const onEnded = useCallback(async () => {
    if (hasEndedRef.current) return
    hasEndedRef.current = true

    try {
      toast.loading('Updating progress...', {
        id: 'progress-toast',
      })

      if (completeOnEnd) {
        await api.put(
          `/courses/${courseId}/chapters/${chapterId}/progress`,
          {
            isCompleted: true,
          },
        )
      }

      if (!nextChapterId) {
        toast.success('Course completed!')
        onOpen()
      }

      toast.success('Progress updated')
      router.refresh()

      if (nextChapterId) {
        router.push(`/courses/${courseId}/chapters/${nextChapterId}`)
      }
    } catch (error) {
      hasEndedRef.current = false
      toast.error('Something went wrong')
    } finally {
      toast.dismiss('progress-toast')
    }
  }, [chapterId, completeOnEnd, courseId, nextChapterId, onOpen, router])

  useEffect(() => {
    if (isLocked || !embedSrc) return

    const handleMessage = (event: MessageEvent) => {
      if (
        event.origin !== 'https://www.youtube.com' &&
        event.origin !== 'https://www.youtube-nocookie.com'
      ) {
        return
      }
      if (event.source !== iframeRef.current?.contentWindow) {
        return
      }
      if (typeof event.data !== 'string') return

      try {
        const data = JSON.parse(event.data) as {
          event?: string
          info?: number | { playerState?: number }
        }

        const isEndedEvent =
          (data.event === 'onStateChange' && data.info === 0) ||
          (data.event === 'infoDelivery' &&
            typeof data.info === 'object' &&
            data.info !== null &&
            data.info.playerState === 0)

        if (isEndedEvent) {
          void onEnded()
        }
      } catch {
        // Ignore non-JSON postMessage payloads
      }
    }

    window.addEventListener('message', handleMessage)
    return () => {
      window.removeEventListener('message', handleMessage)
    }
  }, [embedSrc, isLocked, onEnded])

  const handleIframeLoad = () => {
    setIsReady(true)
    const targetWindow = iframeRef.current?.contentWindow
    if (!targetWindow) return

    targetWindow.postMessage(
      JSON.stringify({ event: 'listening' }),
      'https://www.youtube.com',
    )
    targetWindow.postMessage(
      JSON.stringify({
        event: 'command',
        func: 'addEventListener',
        args: ['onStateChange'],
      }),
      'https://www.youtube.com',
    )
  }

  return (
    <div className="relative w-full aspect-video">
      {!isReady && !isLocked && embedSrc && (
        <div className="absolute inset-0 flex items-center justify-center rounded-md bg-slate-800">
          <Loader2 className="w-8 h-8 animate-spin text-secondary" />
        </div>
      )}

      {isLocked && (
        <div className="absolute inset-0 flex flex-col items-center justify-center rounded-md bg-slate-800 gap-y-2 text-secondary">
          <Lock className="w-8 h-8 text-secondary" />
          <p className="text-sm">This chapter is locked.</p>
        </div>
      )}

      {!isLocked && !embedSrc && (
        <div className="absolute inset-0 flex flex-col items-center justify-center rounded-md bg-slate-800 gap-y-2 text-secondary">
          <VideoOff className="w-8 h-8 text-secondary" />
          <p className="text-sm">Video is unavailable.</p>
        </div>
      )}

      {!isLocked && embedSrc && (
        <iframe
          ref={iframeRef}
          src={embedSrc}
          title={title}
          onLoad={handleIframeLoad}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className={cn(
            'w-full h-full border-0 rounded-md',
            !isReady && 'hidden',
          )}
        />
      )}
    </div>
  )
}
