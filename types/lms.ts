export interface Category {
  id: string
  name: string
  createdAt: Date
  updatedAt: Date
}

export interface Course {
  id: string
  userId: string
  title: string
  description: string | null
  imageUrl: string | null
  price: number | null
  isPublished: boolean
  categoryId: string | null
  createdAt: Date
  updatedAt: Date
}

export interface Attachment {
  id: string
  name: string
  url: string
  courseId: string
  createdAt: Date
  updatedAt: Date
}

export interface Chapter {
  id: string
  title: string
  description: string | null
  videoUrl: string | null
  position: number
  isPublished: boolean
  isFree: boolean
  courseId: string
  createdAt: Date
  updatedAt: Date
}

export interface MuxData {
  id: string
  assetId: string
  playbackId: string | null
  chapterId: string
}

export interface UserProgress {
  id: string
  userId: string
  isCompleted: boolean
  chapterId: string
  createdAt: Date
  updatedAt: Date
}

export interface Purchase {
  id: string
  userId: string
  courseId: string
  createdAt: Date
  updatedAt: Date
}

export interface StripeCustomer {
  id: string
  userId: string
  stripeCustomerId: string
  createdAt: Date
  updatedAt: Date
}
