'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useConversations, useDeleteConversation } from '@/lib/graphql/hooks'
import { Conversation } from '@/lib/graphql/hooks'
import { useAuth } from '@/lib/auth'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import { NewConversation } from './NewConversation'
import { ManageMembers } from './ManageMembers'
import { formatDistanceToNow } from 'date-fns'
import { Sparkles } from 'lucide-react'

interface ConversationListProps {
  selectedConversationId: string | null
}

export function ConversationList({ selectedConversationId }: ConversationListProps) {
  const router = useRouter()
  const { data, isLoading, error } = useConversations()
  const deleteConversation = useDeleteConversation()
  const { user } = useAuth()
  const [manageMembersConversationId, setManageMembersConversationId] = useState<string | null>(null)

  const getConversationDisplayName = (conversation: Conversation): string => {
    if (conversation.name) {
      return conversation.name
    }
    // Show other participants' names (excluding current user)
    const otherParticipants = conversation.participants
      .map((p) => p.user.name)
      .filter(Boolean)
    return otherParticipants.join(', ') || 'Unnamed Conversation'
  }

  const getLastMessagePreview = (conversation: Conversation): string => {
    if (conversation.messages && conversation.messages.length > 0) {
      return conversation.messages[0].content
    }
    return 'No messages yet'
  }

  const handleDeleteConversation = async (conversationId: string) => {
    try {
      await deleteConversation.mutateAsync({ id: conversationId })
      // If the deleted conversation was selected, navigate to /chat
      if (selectedConversationId === conversationId) {
        router.push('/chat')
      }
    } catch (error) {
      console.error('Failed to delete conversation:', error)
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <div className="p-4 border-b border-border">
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="flex-1 overflow-y-auto">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="p-4 border-b border-border">
              <Skeleton className="h-16 w-full" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col h-full">
        <div className="p-4 border-b border-border">
          <h2 className="text-lg font-semibold">Conversations</h2>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <Card className="p-4">
            <p className="text-destructive">Error loading conversations</p>
          </Card>
        </div>
      </div>
    )
  }

  const conversations = data?.conversations || []
  const manageMembersConversation = manageMembersConversationId
    ? conversations.find((c) => c.id === manageMembersConversationId)
    : null

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <h2 className="text-lg font-semibold">Conversations</h2>
        <NewConversation />
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto">
        {conversations.length === 0 ? (
          <div className="flex items-center justify-center h-full p-4">
            <Card className="p-8 text-center">
              <Sparkles className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No conversations yet</p>
            </Card>
          </div>
        ) : (
          conversations.map((conversation) => (
            <ContextMenu key={conversation.id}>
              <ContextMenuTrigger asChild>
                <Button
                  variant={selectedConversationId === conversation.id ? 'secondary' : 'ghost'}
                  className="w-full justify-start h-auto p-4 rounded-none border-b border-border"
                  onClick={() => router.push(`/chat/${conversation.id}`)}
                >
                  <div className="flex flex-col items-start w-full text-left">
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className="font-semibold truncate">
                        {getConversationDisplayName(conversation)}
                      </span>
                      {conversation.lastMessageAt && (
                        <span className="text-xs text-muted-foreground ml-2 shrink-0">
                          {formatDistanceToNow(new Date(conversation.lastMessageAt), { addSuffix: true })}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate w-full">
                      {getLastMessagePreview(conversation)}
                    </p>
                  </div>
                </Button>
              </ContextMenuTrigger>
              <ContextMenuContent>
                <ContextMenuItem
                  onClick={() => {
                    setManageMembersConversationId(conversation.id)
                  }}
                >
                  Manage Members
                </ContextMenuItem>
                <ContextMenuItem
                  variant="destructive"
                  onClick={() => handleDeleteConversation(conversation.id)}
                  disabled={deleteConversation.isPending}
                >
                  Delete Conversation
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          ))
        )}
      </div>

      {/* Manage Members Dialog */}
      {user && manageMembersConversation && (
        <ManageMembers
          conversation={manageMembersConversation}
          currentUserId={user.id}
          open={!!manageMembersConversationId}
          onOpenChange={(open) => {
            if (!open) {
              setManageMembersConversationId(null)
            }
          }}
        />
      )}
    </div>
  )
}
