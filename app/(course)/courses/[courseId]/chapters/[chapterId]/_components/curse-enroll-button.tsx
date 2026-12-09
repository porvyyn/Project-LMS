'use client'

import { api } from '@/lib/api'
import { useState } from 'react'
import toast from 'react-hot-toast'

import { formatPrice } from '@/lib/format'
import { Button } from '@/components/ui/button'

interface CurseEnrollButtonProps {
  price: number
  courseId: string
}

export const CurseEnrollButton = ({
  price,
  courseId,
}: CurseEnrollButtonProps) => {
  const [isLoading, setIsLoading] = useState(false)

  const enroll = async () => {
    try {
      setIsLoading(true)
      const response = await api.post(`/courses/${courseId}/checkout`)
      window.location.assign(response.data.url)
    } catch (error) {
      toast.error('Something went wrong')
    } finally {
      setIsLoading(false)
    }
  }

  const onClick = async () => {
    toast.promise(enroll(), {
      error: 'Something went wrong',
      success: 'Checkout session created',
      loading: 'Creating checkout session...',
    })
  }

  return (
    <Button
      size="sm"
      onClick={onClick}
      disabled={isLoading}
      className="w-full md:w-auto"
    >
      Enroll for {formatPrice(price)}
    </Button>
  )
}
