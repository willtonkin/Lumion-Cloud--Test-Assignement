'use client'

import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { getInitials } from '@/lib/utils/user'
import type { User } from '@/lib/graphql/hooks'

interface UserListItemProps {
  user: User
  showAction?: boolean
  actionLabel?: string
  onAction?: () => void
  isSelected?: boolean
  isCurrentUser?: boolean
  actionDisabled?: boolean
  actionVariant?: 'default' | 'outline' | 'ghost' | 'secondary' | 'destructive' | 'link'
  className?: string
}

export function UserListItem({
  user,
  showAction = false,
  actionLabel,
  onAction,
  isSelected = false,
  isCurrentUser = false,
  actionDisabled = false,
  actionVariant,
  className = '',
}: UserListItemProps) {
  return (
    <div
      className={`flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 ${
        isSelected ? 'bg-primary/10' : ''
      } ${className}`}
    >
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <Avatar className="shrink-0">
          <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">
            {user.name}
            {isCurrentUser && (
              <span className="text-muted-foreground ml-1">(You)</span>
            )}
            {isSelected && !isCurrentUser && (
              <span className="text-primary ml-1">✓</span>
            )}
          </p>
          <p className="text-xs text-muted-foreground truncate">
            {user.email}
          </p>
        </div>
      </div>
      {showAction && onAction && (
        <Button
          variant={actionVariant || (isSelected ? 'default' : 'outline')}
          size="sm"
          onClick={onAction}
          disabled={actionDisabled}
          className="shrink-0"
        >
          {actionLabel || 'Action'}
        </Button>
      )}
    </div>
  )
}

