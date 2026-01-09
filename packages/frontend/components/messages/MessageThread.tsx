'use client'

import { useEffect, useRef, useState } from 'react'
import { useConversation } from '@/lib/graphql/hooks'
import { useQueryClient } from '@tanstack/react-query'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Card } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { format } from 'date-fns'
import { MessageInput } from './MessageInput'
import { ManageMembers } from '@/components/conversations/ManageMembers'
import { cn } from '@/lib/utils'
import { getInitials } from '@/lib/utils/user'
import { MessageCircle, Users } from 'lucide-react'
import {
  connectSocket,
  getSocket,
} from '@/lib/socket'

interface MessageThreadProps {
  conversationId: string
  currentUserId: string
}

interface RealTimeMessage {
  id: string
  content: string
  createdAt: string
  sender: {
    id: string
    name: string
    email?: string
  }
  conversationId: string
}

export function MessageThread({ conversationId, currentUserId }: MessageThreadProps) {
  const { data, isLoading, error } = useConversation(conversationId)
  const queryClient = useQueryClient()
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [typingUsers, setTypingUsers] = useState<Map<string, string>>(new Map())
  const [isManageMembersOpen, setIsManageMembersOpen] = useState(false)

  const conversation = data?.conversation
  const messages = conversation?.messages || []

  // Connect to Socket.io and listen for events
  // Note: User registration is handled globally in ChatPage
  useEffect(() => {
    connectSocket()

    const socket = getSocket()

    // Listen for new messages (only update local cache, global handler updates conversations list)
    const handleNewMessage = (message: RealTimeMessage) => {
      // Only process messages for this conversation
      if (message.conversationId === conversationId) {
        // Update the React Query cache with the new message
        queryClient.setQueryData(
          ['conversation', conversationId, 0, 50],
          (oldData: { conversation?: { messages: RealTimeMessage[] } } | undefined) => {
            if (!oldData?.conversation) return oldData

            // Check if message already exists (avoid duplicates)
            const existingMessage = oldData.conversation.messages.find(
              (m: RealTimeMessage) => m.id === message.id
            )
            if (existingMessage) return oldData

            return {
              ...oldData,
              conversation: {
                ...oldData.conversation,
                messages: [message, ...oldData.conversation.messages],
              },
            }
          }
        )
        // Note: conversations list is updated by global handler in ChatPage
      }
    }

    // Listen for typing indicators
    const handleUserTyping = (data: { userId: string; userName: string; conversationId: string }) => {
      if (data.conversationId === conversationId && data.userId !== currentUserId) {
        setTypingUsers((prev) => {
          const next = new Map(prev)
          next.set(data.userId, data.userName)
          return next
        })
      }
    }

    const handleUserStoppedTyping = (data: { userId: string; conversationId: string }) => {
      if (data.conversationId === conversationId) {
        setTypingUsers((prev) => {
          const next = new Map(prev)
          next.delete(data.userId)
          return next
        })
      }
    }

    socket.on('new_message', handleNewMessage)
    socket.on('user_typing', handleUserTyping)
    socket.on('user_stopped_typing', handleUserStoppedTyping)

    return () => {
      socket.off('new_message', handleNewMessage)
      socket.off('user_typing', handleUserTyping)
      socket.off('user_stopped_typing', handleUserStoppedTyping)
    }
  }, [conversationId, currentUserId, queryClient])

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'auto' })
    }
  }, [messages.length])

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <div className="p-4 border-b border-border">
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="flex-1 p-4 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-16 w-3/4" />
          ))}
        </div>
        <div className="p-4 border-t border-border">
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    )
  }

  if (error || !conversation) {
    return (
      <div className="flex flex-col h-full">
        <div className="p-4 border-b border-border">
          <h2 className="text-lg font-semibold">Error</h2>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <Card className="p-4">
            <p className="text-destructive">Failed to load conversation</p>
          </Card>
        </div>
      </div>
    )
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

  const isGroupConversation = conversation.participants.length > 2

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold">{getConversationName()}</h2>
            {isGroupConversation && (
              <p className="text-sm text-muted-foreground">
                {conversation.participants.length} participants
              </p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setIsManageMembersOpen(true)}
            className="shrink-0"
            aria-label="Manage Members"
          >
            <Users />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 h-0 p-4" ref={scrollAreaRef}>
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <Card className="p-8 text-center">
                <div className="flex flex-col items-center gap-4">
                  <MessageCircle className="w-16 h-16 text-muted-foreground/50" />
                  <p className="text-muted-foreground">No messages yet. Start the conversation!</p>
                </div>
              </Card>
            </div>
          ) : (
            messages
              .slice()
              .reverse()
              .map((message) => {
                const isSent = message?.sender?.id === currentUserId
                return (
                  <div
                    key={message.id}
                    className={cn(
                      'flex',
                      isSent ? 'justify-end' : 'justify-start'
                    )}
                  >
                    <div className="flex max-w-[80%] gap-2">
                      {!isSent && (
                        <Avatar className="shrink-0">
                          <AvatarFallback>{getInitials(message.sender.name || '')}</AvatarFallback>
                        </Avatar>
                      )}
                      <div
                        className={cn(
                          'flex flex-col',
                          isSent ? 'items-end' : 'items-start'
                        )}
                      >
                        {!isSent && (
                          <span className="text-xs text-muted-foreground mb-1 px-2">
                            {message.sender.name}
                          </span>
                        )}
                        <div
                          className={cn(
                            'rounded-2xl px-4 py-2 break-words',
                            isSent
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-foreground'
                          )}
                        >
                          <p className="text-sm">{message.content}</p>
                        </div>
                        <span className="text-xs text-muted-foreground mt-1 px-2">
                          {format(new Date(message.createdAt), 'h:mm a')}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })
          )}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Typing Indicator */}
      {typingUsers.size > 0 && (
        <div className="px-4 py-2 border-t border-border">
          <p className="text-sm text-muted-foreground italic">
            {Array.from(typingUsers.values()).join(', ')} {typingUsers.size === 1 ? 'is' : 'are'}{' '}
            typing...
          </p>
        </div>
      )}

      {/* Input */}
      <div className="p-4 border-t border-border">
        <MessageInput conversationId={conversationId} currentUserId={currentUserId} />
      </div>

      {/* Manage Members Dialog */}
      {conversation && (
        <ManageMembers
          conversation={conversation}
          currentUserId={currentUserId}
          open={isManageMembersOpen}
          onOpenChange={setIsManageMembersOpen}
        />
      )}
    </div>
  )
}
