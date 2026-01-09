// Get the currently authenticated user
export const AUTHENTICATED_USER = `
  query AuthenticatedUser {
    authenticatedItem {
      ... on User {
        id
        name
        email
      }
    }
  }
`

// Authenticate user with email and password
export const AUTHENTICATE_USER = `
  mutation AuthenticateUser($email: String!, $password: String!) {
    authenticateUserWithPassword(email: $email, password: $password) {
      __typename
      ... on UserAuthenticationWithPasswordSuccess {
        sessionToken
        item {
          id
          name
          email
        }
      }
      ... on UserAuthenticationWithPasswordFailure {
        message
      }
    }
  }
`

// Sign out (end session)
export const SIGN_OUT = `
  mutation SignOut {
    endSession
  }
`

// Create a new user (for registration)
export const CREATE_USER = `
  mutation CreateUser($name: String!, $email: String!, $password: String!) {
    createUser(data: { name: $name, email: $email, password: $password }) {
      id
      name
      email
    }
  }
`

// Get all conversations for the current user
export const GET_CONVERSATIONS = `
  query GetConversations {
    conversations(orderBy: { lastMessageAt: desc }) {
      id
      name
      lastMessageAt
      createdAt
      participants {
        id
        user {
          id
          name
          email
        }
        joinedAt
      }
      messages(orderBy: { createdAt: desc }, take: 1) {
        id
        content
        createdAt
        sender {
          id
          name
        }
      }
    }
  }
`

// Get a single conversation with messages
export const GET_CONVERSATION = `
  query GetConversation($id: ID!, $skip: Int = 0, $take: Int = 50) {
    conversation(where: { id: $id }) {
      id
      name
      createdAt
      participants {
        id
        user {
          id
          name
          email
        }
        joinedAt
      }
      messages(orderBy: { createdAt: desc }, skip: $skip, take: $take) {
        id
        content
        createdAt
        sender {
          id
          name
          email
        }
      }
    }
  }
`

// Get all users (for creating new conversations)
export const GET_USERS = `
  query GetUsers {
    users {
      id
      name
      email
    }
  }
`

// Check if a conversation already exists between specific users
// This checks for conversations where all specified users are participants
// Note: This is a simplified check - for exact matches, we'd need to verify participant count matches
export const CHECK_EXISTING_CONVERSATION = `
  query CheckExistingConversation($userIds: [ID!]!) {
    conversations(
      where: {
        participants: {
          every: {
            user: {
              id: { in: $userIds }
            }
          }
        }
      }
    ) {
      id
      name
      participants {
        id
        user {
          id
          name
          email
        }
      }
    }
  }
`

// Create a new conversation with participants
// The current user will be automatically added by the backend hook
// Note: This mutation accepts participants as a JSON structure
// For simplicity, we'll create the conversation and then add participants separately
// Or we can use a simpler approach: create conversation first, then add participants
export const CREATE_CONVERSATION = `
  mutation CreateConversation($name: String) {
    createConversation(
      data: {
        name: $name
      }
    ) {
      id
      name
      participants {
        id
        user {
          id
          name
          email
        }
      }
    }
  }
`

// Add a participant to a conversation
export const ADD_PARTICIPANT = `
  mutation AddParticipant($conversationId: ID!, $userId: ID!) {
    createConversationParticipant(
      data: {
        conversation: { connect: { id: $conversationId } }
        user: { connect: { id: $userId } }
      }
    ) {
      id
      user {
        id
        name
        email
      }
    }
  }
`

// Remove a participant from a conversation
export const REMOVE_PARTICIPANT = `
  mutation RemoveParticipant($participantId: ID!) {
    deleteConversationParticipant(where: { id: $participantId }) {
      id
    }
  }
`

// Send a message
export const SEND_MESSAGE = `
  mutation SendMessage($conversationId: ID!, $content: String!) {
    createMessage(
      data: {
        conversation: { connect: { id: $conversationId } }
        content: $content
      }
    ) {
      id
      content
      createdAt
      sender {
        id
        name
        email
      }
      conversation {
        id
        lastMessageAt
      }
    }
  }
`

// Delete a conversation
export const DELETE_CONVERSATION = `
  mutation DeleteConversation($id: ID!) {
    deleteConversation(where: { id: $id }) {
      id
    }
  }
`
