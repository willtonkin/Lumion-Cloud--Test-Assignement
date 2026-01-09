import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { graphqlRequest } from './client'
import {
  AUTHENTICATED_USER,
  AUTHENTICATE_USER,
  SIGN_OUT,
  CREATE_USER,
  GET_CONVERSATIONS,
  GET_CONVERSATION,
  GET_USERS,
  CHECK_EXISTING_CONVERSATION,
  CREATE_CONVERSATION,
  ADD_PARTICIPANT,
  REMOVE_PARTICIPANT,
  SEND_MESSAGE,
  DELETE_CONVERSATION,
} from './queries'

// Types
export interface User {
  id: string
  name: string
  email: string
}

export interface AuthenticatedUserResponse {
  authenticatedItem: User | null
}

export interface AuthenticateUserResponse {
  authenticateUserWithPassword:
    | {
        __typename: 'UserAuthenticationWithPasswordSuccess'
        sessionToken: string
        item: User
      }
    | {
        __typename: 'UserAuthenticationWithPasswordFailure'
        message: string
      }
}

export interface CreateUserResponse {
  createUser: User
}

export interface Conversation {
  id: string
  name: string | null
  lastMessageAt: string | null
  createdAt: string
  participants: Array<{
    id: string
    user: User
    joinedAt: string
  }>
  messages: Array<{
    id: string
    content: string
    createdAt: string
    sender: {
      id: string
      name: string
      email?: string
    }
  }>
}

export interface GetConversationsResponse {
  conversations: Conversation[]
}

export interface GetConversationResponse {
  conversation: Conversation | null
}

export interface GetUsersResponse {
  users: User[]
}

export interface CheckExistingConversationResponse {
  conversations: Conversation[]
}

export interface CreateConversationResponse {
  createConversation: Conversation
}

export interface AddParticipantResponse {
  createConversationParticipant: {
    id: string
    user: User
  }
}

export interface RemoveParticipantResponse {
  deleteConversationParticipant: {
    id: string
  }
}

export interface SendMessageResponse {
  createMessage: {
    id: string
    content: string
    createdAt: string
    sender: User
    conversation: {
      id: string
      lastMessageAt: string | null
    }
  }
}

export interface DeleteConversationResponse {
  deleteConversation: {
    id: string
  }
}

// Query hooks
export function useAuthenticatedUser() {
  return useQuery<AuthenticatedUserResponse>({
    queryKey: ['authenticatedUser'],
    queryFn: async () => {
      const response = await graphqlRequest<AuthenticatedUserResponse>(AUTHENTICATED_USER)
      if (response.errors) {
        throw new Error(response.errors[0]?.message || 'Failed to fetch authenticated user')
      }
      return response.data!
    },
    staleTime: 0, // Always refetch
    gcTime: 0, // Don't cache
  })
}

export function useConversations() {
  return useQuery<GetConversationsResponse>({
    queryKey: ['conversations'],
    queryFn: async () => {
      const response = await graphqlRequest<GetConversationsResponse>(GET_CONVERSATIONS)
      if (response.errors) {
        throw new Error(response.errors[0]?.message || 'Failed to fetch conversations')
      }
      return response.data!
    },
  })
}

export function useConversation(id: string, skip: number = 0, take: number = 50) {
  return useQuery<GetConversationResponse>({
    queryKey: ['conversation', id, skip, take],
    queryFn: async () => {
      const response = await graphqlRequest<GetConversationResponse>(GET_CONVERSATION, {
        id,
        skip,
        take,
      })
      if (response.errors) {
        throw new Error(response.errors[0]?.message || 'Failed to fetch conversation')
      }
      return response.data!
    },
    enabled: !!id,
  })
}

export function useUsers() {
  return useQuery<GetUsersResponse>({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await graphqlRequest<GetUsersResponse>(GET_USERS)
      if (response.errors) {
        throw new Error(response.errors[0]?.message || 'Failed to fetch users')
      }
      return response.data!
    },
  })
}

export function useCheckExistingConversation(userIds: string[]) {
  return useQuery<CheckExistingConversationResponse>({
    queryKey: ['checkExistingConversation', userIds.sort().join(',')],
    queryFn: async () => {
      const response = await graphqlRequest<CheckExistingConversationResponse>(
        CHECK_EXISTING_CONVERSATION,
        {
          userIds,
        }
      )
      if (response.errors) {
        throw new Error(response.errors[0]?.message || 'Failed to check existing conversation')
      }
      return response.data!
    },
    enabled: userIds.length > 0,
  })
}

// Mutation hooks
export function useAuthenticateUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (variables: { email: string; password: string }) => {
      const response = await graphqlRequest<AuthenticateUserResponse>(
        AUTHENTICATE_USER,
        variables
      )

      if (response.errors) {
        throw new Error(response.errors[0]?.message || 'Authentication failed')
      }

      const authResult = response.data?.authenticateUserWithPassword

      if (authResult?.__typename === 'UserAuthenticationWithPasswordSuccess') {
        // Set the Keystone session cookie
        const sessionToken = authResult.sessionToken
        const maxAge = 30 * 24 * 60 * 60 // 30 days
        document.cookie = `keystonejs-session=${sessionToken}; path=/; SameSite=Lax; max-age=${maxAge}`

        // Invalidate and refetch authenticated user
        queryClient.invalidateQueries({ queryKey: ['authenticatedUser'] })

        return { success: true, user: authResult.item }
      } else if (authResult?.__typename === 'UserAuthenticationWithPasswordFailure') {
        throw new Error(authResult.message)
      }

      throw new Error('Authentication failed')
    },
  })
}

export function useSignOut() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const response = await graphqlRequest(SIGN_OUT)

      if (response.errors) {
        throw new Error(response.errors[0]?.message || 'Sign out failed')
      }

      // Clear the Keystone session cookie
      document.cookie = 'keystonejs-session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'

      // Invalidate all queries
      queryClient.clear()

      return response
    },
  })
}

export function useCreateUser() {
  return useMutation({
    mutationFn: async (variables: { name: string; email: string; password: string }) => {
      const response = await graphqlRequest<CreateUserResponse>(CREATE_USER, variables)

      if (response.errors) {
        throw new Error(response.errors[0]?.message || 'Registration failed')
      }

      return response.data?.createUser
    },
  })
}

export function useCreateConversation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (variables: { participantIds: string[]; name?: string }) => {
      // Create conversation (current user will be auto-added by backend hook)
      const response = await graphqlRequest<CreateConversationResponse>(
        CREATE_CONVERSATION,
        {
          name: variables.name || null,
        }
      )

      if (response.errors) {
        throw new Error(response.errors[0]?.message || 'Failed to create conversation')
      }

      const conversation = response.data?.createConversation

      if (!conversation) {
        throw new Error('Failed to create conversation')
      }

      // Add other participants
      if (variables.participantIds.length > 0) {
        await Promise.all(
          variables.participantIds.map((userId) =>
            graphqlRequest(ADD_PARTICIPANT, {
              conversationId: conversation.id,
              userId,
            })
          )
        )
      }

      // Invalidate conversations list
      queryClient.invalidateQueries({ queryKey: ['conversations'] })

      // Refetch the conversation to get all participants
      queryClient.invalidateQueries({
        queryKey: ['conversation', conversation.id],
      })

      return conversation
    },
  })
}

export function useAddParticipant() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (variables: { conversationId: string; userId: string }) => {
      const response = await graphqlRequest<AddParticipantResponse>(
        ADD_PARTICIPANT,
        variables
      )

      if (response.errors) {
        throw new Error(response.errors[0]?.message || 'Failed to add participant')
      }

      // Invalidate conversation and conversations list
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
      queryClient.invalidateQueries({
        queryKey: ['conversation', variables.conversationId],
      })

      return response.data?.createConversationParticipant
    },
  })
}

export function useRemoveParticipant() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (variables: { participantId: string; conversationId: string }) => {
      const response = await graphqlRequest<RemoveParticipantResponse>(
        REMOVE_PARTICIPANT,
        {
          participantId: variables.participantId,
        }
      )

      if (response.errors) {
        throw new Error(response.errors[0]?.message || 'Failed to remove participant')
      }

      // Invalidate conversation and conversations list
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
      queryClient.invalidateQueries({
        queryKey: ['conversation', variables.conversationId],
      })

      return response.data?.deleteConversationParticipant
    },
  })
}

export function useSendMessage() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (variables: { conversationId: string; content: string }) => {
      const response = await graphqlRequest<SendMessageResponse>(SEND_MESSAGE, variables)

      if (response.errors) {
        throw new Error(response.errors[0]?.message || 'Failed to send message')
      }

      // Invalidate conversation and conversations list
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
      queryClient.invalidateQueries({
        queryKey: ['conversation', variables.conversationId],
      })

      return response.data?.createMessage
    },
  })
}

export function useDeleteConversation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (variables: { id: string }) => {
      const response = await graphqlRequest<DeleteConversationResponse>(
        DELETE_CONVERSATION,
        variables
      )

      if (response.errors) {
        throw new Error(response.errors[0]?.message || 'Failed to delete conversation')
      }

      // Invalidate conversations list and all conversation queries
      queryClient.invalidateQueries({ queryKey: ['conversations'] })
      queryClient.invalidateQueries({
        queryKey: ['conversation', variables.id],
      })

      return response.data?.deleteConversation
    },
  })
}

