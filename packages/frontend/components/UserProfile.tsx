'use client'

import { useAuth, useSignOut } from '@/lib/auth'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { LogOut } from 'lucide-react'

export function UserProfile() {
  const { user } = useAuth()
  const { signOut, loading } = useSignOut()

  if (!user) {
    return null
  }

  // Get initials from name
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <div className="flex items-center gap-3 p-4 border-t border-border">
      <Avatar>
        <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{user.name}</p>
        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={signOut}
        disabled={loading}
        aria-label="Logout"
      >
        <LogOut />
      </Button>
    </div>
  )
}

