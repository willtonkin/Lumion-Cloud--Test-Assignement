'use client'

import { useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ChatLayout } from '@/components/ChatLayout'
import { useConversation } from '@/lib/graphql/hooks'
import { Skeleton } from '@/components/ui/skeleton'
import { Card } from '@/components/ui/card'

export default function ChatConversationPage() {
  const params = useParams()
  const router = useRouter()
  const conversationId = params.id as string

  const { data, isLoading, error } = useConversation(conversationId)

  // Handle invalid conversation IDs
  useEffect(() => {
    if (!isLoading && data && !data.conversation) {
      // Conversation doesn't exist or user doesn't have access
      router.push('/chat')
    }
  }, [data, isLoading, router])

  // Loading state while conversation is loading or doesn't exist
  if (isLoading || !data?.conversation) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Skeleton className="h-8 w-64" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Card className="p-8 text-center">
          <p className="text-destructive">Error loading conversation</p>
        </Card>
      </div>
    )
  }

  return <ChatLayout selectedConversationId={conversationId} />
}

