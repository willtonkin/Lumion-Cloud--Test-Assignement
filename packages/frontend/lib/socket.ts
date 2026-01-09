// Socket.io client for real-time messaging
import { io, Socket } from 'socket.io-client'

const SOCKET_URL = 'http://localhost:3001'

let socket: Socket | null = null

/**
 * Get or create the Socket.io connection
 */
export function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      autoConnect: false,
    })

    socket.on('connect', () => {
      console.log('Socket.io connected:', socket?.id)
    })

    socket.on('disconnect', () => {
      console.log('Socket.io disconnected')
    })

    socket.on('connect_error', (error) => {
      console.error('Socket.io connection error:', error)
    })
  }

  return socket
}

/**
 * Register user with the socket server
 */
export function registerUser(userId: string): void {
  const s = getSocket()
  if (s.connected) {
    s.emit('register_user', userId)
  } else {
    // Register when connected
    s.once('connect', () => {
      s.emit('register_user', userId)
    })
  }
}

/**
 * Connect to Socket.io server and register user
 */
export function connectSocket(userId?: string): Socket {
  const s = getSocket()
  if (!s.connected) {
    s.connect()
  }
  // Register user if userId is provided
  if (userId) {
    if (s.connected) {
      s.emit('register_user', userId)
    } else {
      s.once('connect', () => {
        s.emit('register_user', userId)
      })
    }
  }
  return s
}

/**
 * Disconnect from Socket.io server
 */
export function disconnectSocket(): void {
  if (socket && socket.connected) {
    socket.disconnect()
  }
}


/**
 * Emit typing start event
 */
export function emitTypingStart(conversationId: string, userId: string, userName: string): void {
  const s = getSocket()
  if (s.connected) {
    s.emit('typing_start', { conversationId, userId, userName })
  }
}

/**
 * Emit typing stop event
 */
export function emitTypingStop(conversationId: string, userId: string): void {
  const s = getSocket()
  if (s.connected) {
    s.emit('typing_stop', { conversationId, userId })
  }
}

