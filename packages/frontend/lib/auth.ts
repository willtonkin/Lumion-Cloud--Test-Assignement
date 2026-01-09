'use client'

import { useAuthenticatedUser, useSignOut as useSignOutMutation, User } from './graphql/hooks'
import { useRouter } from 'next/navigation'

export interface AuthResult {
  user: User | null
  loading: boolean
  authenticated: boolean
}

// Hook to get the current authenticated user
export function useAuth(): AuthResult {
  const { data, isLoading, error } = useAuthenticatedUser()

  const user = data?.authenticatedItem as User | null
  const authenticated = !!user && !error

  return {
    user,
    loading: isLoading,
    authenticated,
  }
}

// Function to sign in (kept for backward compatibility, but uses the mutation hook internally)
export async function signIn(email: string, password: string): Promise<{ success: boolean; error?: string }> {
  try {
    const { graphqlRequest } = await import('./graphql/client')
    const { AUTHENTICATE_USER } = await import('./graphql/queries')

    const response = await graphqlRequest<{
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
    }>(AUTHENTICATE_USER, { email, password })

    if (response.errors) {
      return { success: false, error: response.errors[0]?.message || 'Authentication failed' }
    }

    const authResult = response.data?.authenticateUserWithPassword

    if (authResult?.__typename === 'UserAuthenticationWithPasswordSuccess') {
      // Set the Keystone session cookie
      const sessionToken = authResult.sessionToken
      const maxAge = 30 * 24 * 60 * 60 // 30 days
      document.cookie = `keystonejs-session=${sessionToken}; path=/; SameSite=Lax; max-age=${maxAge}`

      return { success: true }
    } else if (authResult?.__typename === 'UserAuthenticationWithPasswordFailure') {
      return { success: false, error: authResult.message }
    }

    return { success: false, error: 'Authentication failed' }
  } catch (error) {
    console.error('Sign in error:', error)
    return { success: false, error: 'An error occurred during sign in' }
  }
}

// Hook for sign out mutation
export function useSignOut() {
  const router = useRouter()
  const { mutate, isPending } = useSignOutMutation()

  return {
    signOut: () => {
      mutate(undefined, {
        onSuccess: () => {
          // Disconnect Socket.io on sign out
          import('@/lib/socket').then(({ disconnectSocket }) => {
            disconnectSocket()
          })
          router.push('/login')
          router.refresh()
        },
      })
    },
    loading: isPending,
  }
}

