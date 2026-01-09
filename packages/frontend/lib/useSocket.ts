import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { connectSocket, disconnectSocket, getSocket } from './socket'

interface SocketMessage {
  id: string
  content: string
  createdAt: string
  sender: {
    id: string
    name: string
    email?: string
  } | null
  conversationId: string
}

interface SocketParticipant {
  id: string
  user: {
    id: string
    name: string
    email?: string
  }
  joinedAt: string
}

interface UseSocketOptions {
  user: { id: string } | null | undefined
  loading: boolean
  authenticated: boolean
  selectedConversationId: string | null
  onConversationRemoved?: (conversationId: string) => void
}

/**
 * Custom hook to manage Socket.io connection and event listeners
 */
export function useSocket({
  user,
  loading,
  authenticated,
  selectedConversationId,
  onConversationRemoved,
}: UseSocketOptions) {
  const queryClient = useQueryClient()

  // Manage Socket.io connection and disconnection
  useEffect(() => {
    if (!loading && authenticated && user) {
      // Connect to Socket.io when authenticated and register user
      connectSocket(user.id)
      return () => {
        // Disconnect when component unmounts or user logs out
        disconnectSocket()
      }
    } else if (!loading && !authenticated) {
      // Disconnect if not authenticated
      disconnectSocket()
    }
  }, [loading, authenticated, user])

  // Listen for new messages from any conversation
  useEffect(() => {
    if (!authenticated || !user) return

    const socket = getSocket()
    const handleNewMessage = (message: SocketMessage) => {
      // Invalidate conversations list to update last message preview
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
      
      // If the conversation is currently loaded, update its cache
      queryClient.invalidateQueries({
        queryKey: ['conversation', message.conversationId],
      })
    }

    socket.on('new_message', handleNewMessage)

    return () => {
      socket.off('new_message', handleNewMessage)
    }
  }, [authenticated, user, queryClient])

  // Listen for participant added events
  useEffect(() => {
    if (!authenticated || !user) return

    const socket = getSocket()
    const handleParticipantAdded = (data: { conversationId: string; participant: SocketParticipant }) => {
      // Invalidate conversations list to show updated participant list
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
      queryClient.invalidateQueries({
        queryKey: ['conversation', data.conversationId],
      })
    }

    socket.on('participant_added', handleParticipantAdded)

    return () => {
      socket.off('participant_added', handleParticipantAdded)
    }
  }, [authenticated, user, queryClient])

  // Listen for participant removed events
  useEffect(() => {
    if (!authenticated || !user) return

    const socket = getSocket()
    const handleParticipantRemoved = (data: { conversationId: string; participantId: string; userId: string }) => {
      // If current user was removed, clear selection if that conversation was selected
      if (data.userId === user.id && selectedConversationId === data.conversationId) {
        onConversationRemoved?.(data.conversationId)
      }
      
      // Invalidate conversations list and conversation data
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
      queryClient.invalidateQueries({
        queryKey: ['conversation', data.conversationId],
      })
    }

    socket.on('participant_removed', handleParticipantRemoved)

    return () => {
      socket.off('participant_removed', handleParticipantRemoved)
    }
  }, [authenticated, user, queryClient, selectedConversationId, onConversationRemoved])

  // Handle reconnection - re-register user
  useEffect(() => {
    if (!authenticated || !user) return

    const socket = getSocket()
    const handleReconnect = () => {
      console.log('Socket.io reconnected')
      // Re-register user after reconnection
      if (user?.id) {
        socket.emit('register_user', user.id)
      }
    }

    socket.on('reconnect', handleReconnect)

    return () => {
      socket.off('reconnect', handleReconnect)
    }
  }, [authenticated, user])

  // Listen for reconnect attempts (logging only)
  useEffect(() => {
    if (!authenticated || !user) return

    const socket = getSocket()
    const handleReconnectAttempt = () => {
      console.log('Socket.io attempting to reconnect...')
    }

    socket.on('reconnect_attempt', handleReconnectAttempt)

    return () => {
      socket.off('reconnect_attempt', handleReconnectAttempt)
    }
  }, [authenticated, user])
}

