'use client'

import { useState, useMemo } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { useUsers, useAddParticipant, useRemoveParticipant, type Conversation } from '@/lib/graphql/hooks'
import { UserListItem } from './UserListItem'

interface ManageMembersProps {
  conversation: Conversation
  currentUserId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ManageMembers({
  conversation,
  currentUserId,
  open,
  onOpenChange,
}: ManageMembersProps) {
  const { data: usersData, isLoading: isLoadingUsers } = useUsers()
  const addParticipant = useAddParticipant()
  const removeParticipant = useRemoveParticipant()
  const [searchQuery, setSearchQuery] = useState('')

  const currentParticipantIds = useMemo(
    () => new Set(conversation.participants.map((p) => p.user.id)),
    [conversation.participants]
  )

  // Filter available users (exclude current participants and current user)
  const availableUsers = useMemo(() => {
    if (!usersData?.users) return []
    return usersData.users.filter(
      (user) => !currentParticipantIds.has(user.id) && user.id !== currentUserId
    )
  }, [usersData, currentParticipantIds, currentUserId])

  // Filter available users by search query
  const filteredAvailableUsers = useMemo(() => {
    if (!searchQuery.trim()) return availableUsers
    const query = searchQuery.toLowerCase()
    return availableUsers.filter(
      (user) =>
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query)
    )
  }, [availableUsers, searchQuery])

  const handleAddParticipant = async (userId: string) => {
    try {
      await addParticipant.mutateAsync({
        conversationId: conversation.id,
        userId,
      })
      setSearchQuery('') // Clear search after adding
    } catch (error) {
      console.error('Failed to add participant:', error)
    }
  }

  const handleRemoveParticipant = async (participantId: string) => {
    try {
      await removeParticipant.mutateAsync({
        participantId,
        conversationId: conversation.id,
      })
    } catch (error) {
      console.error('Failed to remove participant:', error)
    }
  }

  // Get conversation display name
  const getConversationName = (): string => {
    if (conversation.name) {
      return conversation.name
    }
    const otherParticipants = conversation.participants
      .filter((p) => p.user.id !== currentUserId)
      .map((p) => p.user.name)
      .filter(Boolean)
    return otherParticipants.join(', ') || 'Conversation'
  }

  const conversationDisplayName = getConversationName()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Manage Members - {conversationDisplayName}</DialogTitle>
          <DialogDescription>
            Add or remove members from this conversation
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Current Members */}
          <div>
            <h3 className="text-sm font-medium mb-2">Current Members</h3>
            <ScrollArea className="max-h-48">
              <div className="space-y-2">
                {conversation.participants.map((participant) => {
                  const user = participant.user
                  const isCurrentUser = user.id === currentUserId
                  return (
                    <UserListItem
                      key={participant.id}
                      user={user}
                      isCurrentUser={isCurrentUser}
                      showAction={!isCurrentUser}
                      actionLabel="Remove"
                      actionVariant="ghost"
                      onAction={() => handleRemoveParticipant(participant.id)}
                      actionDisabled={removeParticipant.isPending}
                    />
                  )
                })}
              </div>
            </ScrollArea>
          </div>

          {/* Add Members */}
          <div>
            <h3 className="text-sm font-medium mb-2">Add Members</h3>
            <Input
              placeholder="Search users by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="mb-2"
            />
            {isLoadingUsers ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : filteredAvailableUsers.length === 0 ? (
              <div className="p-4 text-center text-sm text-muted-foreground">
                {searchQuery.trim()
                  ? 'No users found matching your search'
                  : 'No users available to add'}
              </div>
            ) : (
              <ScrollArea className="max-h-48">
                <div className="space-y-2">
                  {filteredAvailableUsers.map((user) => (
                    <UserListItem
                      key={user.id}
                      user={user}
                      showAction
                      actionLabel="Add"
                      onAction={() => handleAddParticipant(user.id)}
                      actionDisabled={addParticipant.isPending}
                    />
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

