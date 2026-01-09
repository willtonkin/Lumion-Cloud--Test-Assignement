'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/auth'
import { useRouter } from 'next/navigation'
import { ConversationList } from '@/components/conversations/ConversationList'
import { MessageThread } from '@/components/messages/MessageThread'
import { UserProfile } from '@/components/UserProfile'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ResizableDivider } from '@/components/ui/resizable-divider'
import { useSocket } from '@/lib/useSocket'
import { MessagesSquare } from 'lucide-react'

const STORAGE_KEY = 'chat-left-panel-width'

function getInitialWidth(): number {
  if (typeof window === 'undefined') return 320
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored) {
    const width = parseInt(stored, 10)
    if (!isNaN(width) && width >= 200 && width <= 800) {
      return width
    }
  }
  // Default responsive widths
  if (window.innerWidth >= 1024) return 320 // lg
  if (window.innerWidth >= 768) return 280 // md
  return 240 // sm
}

interface ChatLayoutProps {
  selectedConversationId: string | null
}

export function ChatLayout({ selectedConversationId }: ChatLayoutProps) {
  const { user, loading, authenticated } = useAuth()
  const router = useRouter()
  const [leftPanelWidth, setLeftPanelWidth] = useState<number>(getInitialWidth)

  // Manage Socket.io connection and event listeners
  useSocket({
    user,
    loading,
    authenticated,
    selectedConversationId,
    onConversationRemoved: () => {
      // Navigate to /chat when conversation is removed
      router.push('/chat')
    },
  })

  useEffect(() => {
    if (!loading && (!authenticated || !user)) {
      router.push('/')
    }
  }, [loading, authenticated, user, router])

  const handleResize = (width: number) => {
    setLeftPanelWidth(width)
    localStorage.setItem(STORAGE_KEY, width.toString())
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Skeleton className="h-8 w-64" />
      </div>
    )
  }

  if (!authenticated || !user) {
    return null
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Conversation List - Left Side */}
      <div
        className="flex flex-col border-r border-border shrink-0"
        style={{ width: `${leftPanelWidth}px` }}
      >
        <div className="flex-1 overflow-hidden">
          <ConversationList selectedConversationId={selectedConversationId} />
        </div>
        <UserProfile />
      </div>

      {/* Resizable Divider */}
      <ResizableDivider
        onResize={handleResize}
        initialWidth={leftPanelWidth}
        minWidth={200}
        maxWidth={600}
      />

      {/* Message Thread - Right Side */}
      <div className="flex-1 flex flex-col min-w-0">
        {selectedConversationId ? (
          <MessageThread conversationId={selectedConversationId} currentUserId={user.id} />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <Card className="p-8 text-center">
              <div className="flex justify-center mb-6">
                <MessagesSquare className="w-24 h-24 text-primary" strokeWidth={1.5} />
              </div>
              <h2 className="text-xl font-semibold mb-2">Select a conversation</h2>
              <p className="text-muted-foreground">Choose a conversation from the list to start messaging</p>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}

