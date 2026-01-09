'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useUsers, useCreateConversation } from '@/lib/graphql/hooks'
import { useAuth } from '@/lib/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { UserListItem } from './UserListItem'
import { Plus } from 'lucide-react'

export function NewConversation() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([])
  const [conversationName, setConversationName] = useState('')

  const { user: currentUser } = useAuth()
  const { data: usersData, isLoading: usersLoading } = useUsers()
  const createConversation = useCreateConversation()

  const currentUserId = currentUser?.id

  // Filter users based on search query, excluding current user
  const filteredUsers = useMemo(() => {
    const users = usersData?.users || []
    if (!searchQuery.trim()) {
      return users.filter((user) => user.id !== currentUserId)
    }
    const query = searchQuery.toLowerCase()
    return users.filter(
      (user) =>
        user.id !== currentUserId &&
        (user.name.toLowerCase().includes(query) ||
          user.email.toLowerCase().includes(query))
    )
  }, [usersData?.users, searchQuery, currentUserId])

  const toggleUserSelection = (userId: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    )
  }

  const handleCreate = async () => {
    if (selectedUserIds.length === 0) return

    try {
      const result = await createConversation.mutateAsync({
        participantIds: selectedUserIds,
        name: conversationName || undefined,
      })

      if (result?.id) {
        setOpen(false)
        setSelectedUserIds([])
        setConversationName('')
        setSearchQuery('')
        router.push(`/chat/${result.id}`)
      }
    } catch (error) {
      console.error('Failed to create conversation:', error)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" variant="outline">
          <Plus className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>New Conversation</DialogTitle>
          <DialogDescription>
            Select users to start a conversation with. You can add multiple participants.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Conversation Name (optional) */}
          <div className="space-y-2">
            <Label htmlFor="conversation-name">Conversation Name (optional)</Label>
            <Input
              id="conversation-name"
              placeholder="Enter a name for this conversation"
              value={conversationName}
              onChange={(e) => setConversationName(e.target.value)}
            />
          </div>

          {/* User List */}
          <div className="space-y-2">
            <h3 className="text-sm font-medium">Select Participants</h3>
            <Input
              placeholder="Search users by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="mb-2"
            />
            {usersLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-4 text-center text-sm text-muted-foreground">
                {searchQuery.trim()
                  ? 'No users found matching your search'
                  : 'No users available to add'}
              </div>
            ) : (
              <ScrollArea className="max-h-48">
                <div className="space-y-2">
                  {filteredUsers.map((user) => (
                    <div
                      key={user.id}
                      onClick={() => toggleUserSelection(user.id)}
                      className="cursor-pointer"
                    >
                      <UserListItem
                        user={user}
                        isSelected={selectedUserIds.includes(user.id)}
                      />
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>

          {/* Selected Count */}
          {selectedUserIds.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {selectedUserIds.length} participant{selectedUserIds.length !== 1 ? 's' : ''} selected
            </p>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={selectedUserIds.length === 0 || createConversation.isPending}
            >
              {createConversation.isPending ? 'Creating...' : 'Create Conversation'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
