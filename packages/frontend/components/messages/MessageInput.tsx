'use client'

import { useState, useEffect, useRef } from 'react'
import { useSendMessage, useAuthenticatedUser } from '@/lib/graphql/hooks'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Send } from 'lucide-react'
import { emitTypingStart, emitTypingStop } from '@/lib/socket'

interface MessageInputProps {
  conversationId: string
  currentUserId: string
}

export function MessageInput({ conversationId, currentUserId }: MessageInputProps) {
  const [content, setContent] = useState('')
  const sendMessage = useSendMessage()
  const { data: authData } = useAuthenticatedUser()
  const isTypingRef = useRef(false)

  const userName = authData?.authenticatedItem?.name || 'User'

  // Clean up typing indicator on unmount
  useEffect(() => {
    return () => {
      if (isTypingRef.current) {
        emitTypingStop(conversationId, currentUserId)
      }
    }
  }, [conversationId, currentUserId])

  const handleTyping = () => {
    // Emit typing start - server will handle debouncing
    if (!isTypingRef.current) {
      isTypingRef.current = true
    }
    emitTypingStart(conversationId, currentUserId, userName)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim() || sendMessage.isPending) return

    // Stop typing indicator immediately
    if (isTypingRef.current) {
      isTypingRef.current = false
      emitTypingStop(conversationId, currentUserId)
    }

    const messageContent = content.trim()
    setContent('')

    try {
      await sendMessage.mutateAsync({
        conversationId,
        content: messageContent,
      })
    } catch (error) {
      console.error('Failed to send message:', error)
      // Restore content on error
      setContent(messageContent)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setContent(e.target.value)
    if (e.target.value.trim()) {
      handleTyping()
    } else {
      // Stop typing if input is cleared
      if (isTypingRef.current) {
        isTypingRef.current = false
        emitTypingStop(conversationId, currentUserId)
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <Input
        value={content}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder="Type a message..."
        disabled={sendMessage.isPending}
        className="flex-1"
      />
      <Button type="submit" disabled={!content.trim() || sendMessage.isPending} size="icon">
        <Send className="h-4 w-4" />
      </Button>
    </form>
  )
}
