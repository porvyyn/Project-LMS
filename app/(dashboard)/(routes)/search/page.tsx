import { redirect } from 'next/navigation'

import { auth } from '@/lib/auth'
import { adminDb } from '@/lib/firebase-admin'
import { COLLECTIONS, queryToData } from '@/lib/firestore-helpers'
import { getCourses } from '@/actions/get-courses'
import type { Category } from '@/types/lms'
import { Categories } from './_components/categories'
import { SearchInput } from '@/components/search-input'
import { CoursesList } from '@/components/courses-list'

interface SearchPageProps {
  searchParams: {
    title: string
    categoryId: string
  }
}

const SearchPage = async ({ searchParams }: SearchPageProps) => {
  const { userId } = await auth()

  if (!userId) return redirect('/')

  const categoriesSnap = await adminDb
    .collection(COLLECTIONS.CATEGORIES)
    .orderBy('name', 'asc')
    .get()

  const categories = queryToData<Category>(categoriesSnap)

  const courses = await getCourses({
    userId,
    ...searchParams,
  })

  return (
    <>
      <div className="block px-6 pt-6 md:hidden md:mb-0">
        <SearchInput />
      </div>

      <div className="p-6 space-y-4">
        <Categories items={categories} />
        <CoursesList items={courses} />
      </div>
    </>
  )
}

export default SearchPage
