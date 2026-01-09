// Socket.io server setup for real-time messaging
import { Server as SocketIOServer } from 'socket.io'
import { Server as HTTPServer } from 'http'

let io: SocketIOServer | null = null

// Track online users: userId -> Set of socketIds
// A user can have multiple socket connections (e.g., multiple tabs)
const onlineUsers = new Map<string, Set<string>>()

// Track socket to userId mapping for cleanup on disconnect
const socketToUserId = new Map<string, string>()

// Cache conversation participants: conversationId -> Set of userIds
// This is updated when participants are added/removed
const conversationParticipants = new Map<string, Set<string>>()

// Track typing state and timers per user per conversation
// Key: `${conversationId}:${userId}`, Value: NodeJS.Timeout
const typingTimers = new Map<string, NodeJS.Timeout>()

const TYPING_DEBOUNCE_MS = 3000 // Stop typing indicator after 3 seconds of inactivity

/**
 * Initialize Socket.io server with an HTTP server
 * This is called by KeystoneJS's extendHttpServer hook
 */
export function initializeSocketIOWithServer(server: HTTPServer): SocketIOServer {
  if (!io) {
    io = new SocketIOServer(server, {
      cors: {
        origin: 'http://localhost:3000',
        credentials: true,
        methods: ['GET', 'POST'],
      },
      transports: ['websocket', 'polling'],
    })
    setupSocketHandlers(io)
    console.log('Socket.io initialized successfully with KeystoneJS HTTP server')
  }
  return io
}

/**
 * Set up Socket.io event handlers
 */
function setupSocketHandlers(ioInstance: SocketIOServer) {
  ioInstance.on('connection', (socket) => {
    console.log('Client connected:', socket.id)

    // Handle user registration
    socket.on('register_user', (userId: string) => {
      if (!userId) {
        console.warn(`Socket ${socket.id} attempted to register without userId`)
        return
      }

      // Add socket to user's set
      if (!onlineUsers.has(userId)) {
        onlineUsers.set(userId, new Set())
      }
      onlineUsers.get(userId)!.add(socket.id)
      socketToUserId.set(socket.id, userId)
      console.log(`User ${userId} registered with socket ${socket.id}`)
    })

    // Handle typing indicators with server-side debouncing
    socket.on('typing_start', (data: { conversationId: string; userId: string; userName: string }) => {
      const key = `${data.conversationId}:${data.userId}`
      
      // Clear existing timer if any
      const existingTimer = typingTimers.get(key)
      if (existingTimer) {
        clearTimeout(existingTimer)
      }
      
      // Get participant userIds for this conversation
      const participantUserIds = Array.from(conversationParticipants.get(data.conversationId) || [])
      
      // Emit typing indicator to other participants
      if (participantUserIds.length > 0) {
        emitUserTyping(participantUserIds, data.userId, data.conversationId, data.userName)
      }
      
      // Set timer to automatically stop typing after inactivity
      const timer = setTimeout(() => {
        typingTimers.delete(key)
        const participantUserIds = Array.from(conversationParticipants.get(data.conversationId) || [])
        if (participantUserIds.length > 0) {
          emitUserStoppedTyping(participantUserIds, data.userId, data.conversationId)
        }
      }, TYPING_DEBOUNCE_MS)
      
      typingTimers.set(key, timer)
    })

    // Handle explicit typing stop (e.g., when user submits message or clears input)
    socket.on('typing_stop', (data: { conversationId: string; userId: string }) => {
      const key = `${data.conversationId}:${data.userId}`
      
      // Clear the timer
      const timer = typingTimers.get(key)
      if (timer) {
        clearTimeout(timer)
        typingTimers.delete(key)
      }
      
      // Emit stop typing immediately
      const participantUserIds = Array.from(conversationParticipants.get(data.conversationId) || [])
      if (participantUserIds.length > 0) {
        emitUserStoppedTyping(participantUserIds, data.userId, data.conversationId)
      }
    })

    socket.on('disconnect', () => {
      const userId = socketToUserId.get(socket.id)
      if (userId) {
        const userSockets = onlineUsers.get(userId)
        if (userSockets) {
          userSockets.delete(socket.id)
          if (userSockets.size === 0) {
            onlineUsers.delete(userId)
            console.log(`User ${userId} is now offline (all sockets disconnected)`)
          } else {
            console.log(`User ${userId} disconnected socket ${socket.id} (${userSockets.size} remaining)`)
          }
        }
        socketToUserId.delete(socket.id)
      }
      console.log('Client disconnected:', socket.id)
    })
  })
}

/**
 * Get the Socket.io server instance
 */
export function getIO(): SocketIOServer {
  if (!io) {
    throw new Error('Socket.io server not initialized. Call initializeSocketIO first.')
  }
  return io
}

/**
 * Helper function to send an event to specific user sockets
 */
function emitToUsers(userIds: string[], event: string, data: any) {
  if (!io) {
    console.warn('Socket.io server not initialized, cannot emit event')
    return
  }

  const socketsToEmit: Set<string> = new Set()
  
  // Collect all socket IDs for the given user IDs
  for (const userId of userIds) {
    const userSockets = onlineUsers.get(userId)
    if (userSockets) {
      userSockets.forEach((socketId) => {
        socketsToEmit.add(socketId)
      })
    }
  }

  // Emit to all collected sockets
  socketsToEmit.forEach((socketId) => {
    const socket = io!.sockets.sockets.get(socketId)
    if (socket) {
      socket.emit(event, data)
    }
  })
}

/**
 * Emit a new message event to all online participants in a conversation
 */
export function emitNewMessage(participantUserIds: string[], message: any) {
  if (!io) {
    console.warn('Socket.io server not initialized, cannot emit message')
    return
  }
  emitToUsers(participantUserIds, 'new_message', message)
}

/**
 * Emit a participant added event to all online participants in a conversation
 */
export function emitParticipantAdded(participantUserIds: string[], conversationId: string, participant: any) {
  if (!io) {
    console.warn('Socket.io server not initialized, cannot emit participant added event')
    return
  }
  emitToUsers(participantUserIds, 'participant_added', {
    conversationId,
    participant,
  })
}

/**
 * Emit a participant removed event to all online participants in a conversation
 */
export function emitParticipantRemoved(participantUserIds: string[], conversationId: string, participantId: string, userId: string) {
  if (!io) {
    console.warn('Socket.io server not initialized, cannot emit participant removed event')
    return
  }
  emitToUsers(participantUserIds, 'participant_removed', {
    conversationId,
    participantId,
    userId,
  })
}

/**
 * Emit typing indicator to all online participants in a conversation (except the typing user)
 */
export function emitUserTyping(participantUserIds: string[], typingUserId: string, conversationId: string, userName: string) {
  if (!io) {
    console.warn('Socket.io server not initialized, cannot emit typing event')
    return
  }
  // Filter out the typing user from recipients
  const recipientIds = participantUserIds.filter((id) => id !== typingUserId)
  emitToUsers(recipientIds, 'user_typing', {
    userId: typingUserId,
    userName,
    conversationId,
  })
}

/**
 * Emit typing stop indicator to all online participants in a conversation (except the typing user)
 */
export function emitUserStoppedTyping(participantUserIds: string[], typingUserId: string, conversationId: string) {
  if (!io) {
    console.warn('Socket.io server not initialized, cannot emit typing stop event')
    return
  }
  // Filter out the typing user from recipients
  const recipientIds = participantUserIds.filter((id) => id !== typingUserId)
  emitToUsers(recipientIds, 'user_stopped_typing', {
    userId: typingUserId,
    conversationId,
  })
}

/**
 * Update the conversation participants cache
 * Call this when participants are added or removed
 */
export function updateConversationParticipants(conversationId: string, participantUserIds: string[]) {
  conversationParticipants.set(conversationId, new Set(participantUserIds))
}

/**
 * Remove a conversation from the cache (e.g., when conversation is deleted)
 */
export function removeConversationFromCache(conversationId: string) {
  conversationParticipants.delete(conversationId)
}
