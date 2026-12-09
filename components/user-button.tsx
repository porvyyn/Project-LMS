'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LogIn, LogOut, User as UserIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useAuth } from '@/components/providers/auth-provider'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface UserButtonProps {
  afterSignOutUrl?: string
}

export const UserButton = ({ afterSignOutUrl = '/' }: UserButtonProps) => {
  const router = useRouter()
  const { user, isLoaded, signOut } = useAuth()

  if (!isLoaded) {
    return <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse" />
  }

  if (!user) {
    return (
      <Link href="/sign-in">
        <Button size="sm" variant="outline">
          <LogIn className="w-4 h-4 mr-2" />
          Sign in
        </Button>
      </Link>
    )
  }

  const initials =
    user.displayName?.[0]?.toUpperCase() ||
    user.email?.[0]?.toUpperCase() ||
    'U'

  const handleSignOut = async () => {
    await signOut()
    router.push(afterSignOutUrl)
    router.refresh()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center justify-center w-8 h-8 overflow-hidden text-sm font-semibold text-white rounded-full bg-sky-700 hover:opacity-90 focus:outline-none"
          aria-label="Account menu"
        >
          {user.photoURL ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.photoURL}
              alt={user.displayName || 'User'}
              className="object-cover w-full h-full"
            />
          ) : (
            initials
          )}
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none flex items-center gap-1.5">
              <UserIcon className="w-3.5 h-3.5 text-slate-500" />
              {user.displayName || 'User'}
            </p>
            <p className="text-xs leading-none text-muted-foreground truncate">
              {user.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={handleSignOut}
          className="text-red-600 cursor-pointer focus:text-red-600"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
