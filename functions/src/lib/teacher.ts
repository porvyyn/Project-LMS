export const isTeacher = (userId?: string | null) => {
  const teacherId =
    process.env.TEACHER_ID || process.env.NEXT_PUBLIC_TEACHER_ID
  return Boolean(userId && teacherId && userId === teacherId)
}
