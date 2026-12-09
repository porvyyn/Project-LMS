'use client'

import { useCallback, useState } from 'react'
import toast from 'react-hot-toast'
import { useDropzone, type Accept } from 'react-dropzone'
import { UploadCloud, Loader2 } from 'lucide-react'
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage'

import { firebaseAuth, firebaseStorage } from '@/lib/firebase'
import { Progress } from '@/components/ui/progress'

export type UploadEndpoint = 'courseImage' | 'courseAttachment' | 'chapterVideo'

interface FileUploadProps {
  onChange: (url?: string) => void
  endpoint: UploadEndpoint
}

const ENDPOINT_CONFIG: Record<
  UploadEndpoint,
  { folder: string; accept?: Accept; label: string; maxSize: number }
> = {
  courseImage: {
    folder: 'courses/images',
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] },
    label: 'Pilih atau drag gambar (maks. 4MB)',
    maxSize: 4 * 1024 * 1024,
  },
  courseAttachment: {
    folder: 'courses/attachments',
    label: 'Pilih atau drag file lampiran (maks. 16MB)',
    maxSize: 16 * 1024 * 1024,
  },
  chapterVideo: {
    folder: 'courses/videos',
    accept: { 'video/*': ['.mp4', '.mov', '.webm'] },
    label: 'Pilih atau drag video (maks. 512MB)',
    maxSize: 512 * 1024 * 1024,
  },
}

export const FileUpload = ({ onChange, endpoint }: FileUploadProps) => {
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  const config = ENDPOINT_CONFIG[endpoint]

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0]
      if (!file) return

      const userId = firebaseAuth.currentUser?.uid || 'anonymous'
      const safeName = `${Date.now()}-${file.name.replace(/\s+/g, '_')}`
      const storageRef = ref(
        firebaseStorage,
        `${config.folder}/${userId}/${safeName}`,
      )

      setIsUploading(true)
      setProgress(0)

      const uploadTask = uploadBytesResumable(storageRef, file)

      uploadTask.on(
        'state_changed',
        snapshot => {
          const pct = Math.round(
            (snapshot.bytesTransferred / snapshot.totalBytes) * 100,
          )
          setProgress(pct)
        },
        error => {
          console.error('[FIREBASE_STORAGE_UPLOAD]', error)
          toast.error('Upload failed. Please try again.')
          setIsUploading(false)
        },
        async () => {
          try {
            const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref)
            onChange(downloadUrl)
          } catch (error) {
            console.error('[FIREBASE_STORAGE_URL]', error)
            toast.error('Failed to get uploaded file URL.')
          } finally {
            setIsUploading(false)
          }
        },
      )
    },
    [config.folder, onChange],
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: config.accept,
    maxSize: config.maxSize,
    multiple: false,
    disabled: isUploading,
    onDropRejected: () => {
      toast.error('File tidak valid atau ukuran melebihi batas.')
    },
  })

  return (
    <div
      {...getRootProps()}
      className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg cursor-pointer transition ${
        isDragActive
          ? 'border-sky-700 bg-sky-50'
          : 'border-slate-300 bg-slate-50 hover:bg-slate-100'
      }`}
    >
      <input {...getInputProps()} />

      {isUploading ? (
        <div className="flex flex-col items-center w-full max-w-xs gap-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-sky-700" />
          <p className="text-sm text-slate-600">Uploading... {progress}%</p>
          <Progress value={progress} className="w-full h-2" />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-y-2 text-center">
          <UploadCloud className="w-10 h-10 text-slate-500" />
          <p className="text-sm font-medium text-slate-700">{config.label}</p>
          <p className="text-xs text-slate-500">
            Klik atau jatuhkan file ke area ini
          </p>
        </div>
      )}
    </div>
  )
}
