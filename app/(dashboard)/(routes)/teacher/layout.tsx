import { redirect } from 'next/navigation'

import { auth } from '@/lib/auth'
import { isTeacher } from '@/lib/teacher'

export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { userId } = await auth()

  if (!userId || !isTeacher(userId)) return redirect('/')

  return <>{children}</>
}
