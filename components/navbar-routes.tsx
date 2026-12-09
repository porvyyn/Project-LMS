'use client'

import Link from 'next/link'
import { LogOut } from 'lucide-react'
import { usePathname } from 'next/navigation'

import { isTeacher } from '@/lib/teacher'
import { SearchInput } from './search-input'
import { Button } from '@/components/ui/button'
import { UserButton } from '@/components/user-button'
import { useAuth } from '@/components/providers/auth-provider'

export const NavbarRoutes = () => {
  const { userId } = useAuth()
  const pathname = usePathname()

  const isSearchPage = pathname === '/search'
  const isCoursePage = pathname?.includes('/courses')
  const isTeacherPage = pathname?.startsWith('/teacher')

  return (
    <>
      {isSearchPage && (
        <div className="hidden md:block">
          <SearchInput />
        </div>
      )}

      <div className="flex ml-auto gap-x-2 items-center">
        {isTeacherPage || isCoursePage ? (
          <Link href="/">
            <Button size="sm" variant="ghost">
              <LogOut className="w-4 h-4 mr-2" />
              <span>Exit</span>
            </Button>
          </Link>
        ) : isTeacher(userId) ? (
          <Link href="/teacher/courses">
            <Button size="sm" variant="ghost">
              Teacher Mode
            </Button>
          </Link>
        ) : null}

        <UserButton afterSignOutUrl="/" />
      </div>
    </>
  )
}
