// Chat Application Schema
// This file defines the lists, fields, hooks, and access control for the chat application

import { list } from '@keystone-6/core'
import { allowAll } from '@keystone-6/core/access'
import {
  text,
  relationship,
  password,
  timestamp,
} from '@keystone-6/core/fields'
import { type Lists } from '.keystone/types'
import { emitNewMessage, emitParticipantAdded, emitParticipantRemoved, updateConversationParticipants } from './socket'

// Helper function for filtering conversations by participant
const filterConversationsByParticipant = ({ session }: { session?: { data?: { id?: string } } }) => {
  if (!session?.data?.id) {
    return false
  }
  return {
    participants: {
      some: {
        user: {
          id: {
            equals: session.data.id,
          },
        },
      },
    },
  }
}

export const lists = {
  User: list({
    access: allowAll,
    fields: {
      name: text({ validation: { isRequired: true } }),
      email: text({
        validation: { isRequired: true },
        isIndexed: 'unique',
      }),
      password: password({ validation: { isRequired: true } }),
      // Relationships
      conversations: relationship({
        ref: 'ConversationParticipant.user',
        many: true,
      }),
      messages: relationship({
        ref: 'Message.sender',
        many: true,
      }),
      createdAt: timestamp({
        defaultValue: { kind: 'now' },
      }),
    },
  }),

  Conversation: list({
    access: {
      filter: {
        query: filterConversationsByParticipant,
        update: filterConversationsByParticipant,
        delete: filterConversationsByParticipant,
      },
      operation: {
        query: ({ session }) => !!session?.data?.id,
        create: ({ session }) => !!session?.data?.id,
        update: ({ session }) => !!session?.data?.id,
        delete: ({ session }) => !!session?.data?.id,
      },
    },
    fields: {
      name: text(),
      participants: relationship({
        ref: 'ConversationParticipant.conversation',
        many: true,
      }),
      messages: relationship({
        ref: 'Message.conversation',
        many: true,
      }),
      lastMessageAt: timestamp(),
      createdAt: timestamp({
        defaultValue: { kind: 'now' },
      }),
      updatedAt: timestamp({
        defaultValue: { kind: 'now' },
        // @ts-ignore - updatedAt is a valid property but TypeScript types may not reflect it
        updatedAt: true,
      }),
    },
    hooks: {
      resolveInput: async ({ resolvedData, operation, context }) => {
        // When creating a conversation, automatically add the current user as a participant
        if (operation === 'create' && context.session?.data?.id) {
          // The participant will be created via the relationship
          // We'll handle this in the ConversationParticipant hook
        }
        // Auto-generate a name if one is not provided
        if (operation === 'create' && (!resolvedData.name || (typeof resolvedData.name === 'string' && resolvedData.name.trim() === ''))) {
          resolvedData.name = 'New Conversation'
        }
        return resolvedData
      },
      afterOperation: async ({ operation, item, context }) => {
        // After creating a conversation, add the current user as a participant
        if (operation === 'create' && item && context.session?.data?.id) {
          await context.sudo().db.ConversationParticipant.createOne({
            data: {
              user: { connect: { id: context.session.data.id } },
              conversation: { connect: { id: item.id } },
            },
          })
        }
      },
    },
  }),

  ConversationParticipant: list({
    access: allowAll,
    fields: {
      user: relationship({
        ref: 'User.conversations',
        many: false,
      }),
      conversation: relationship({
        ref: 'Conversation.participants',
        many: false,
      }),
      joinedAt: timestamp({
        defaultValue: { kind: 'now' },
      }),
      lastReadAt: timestamp(),
    },
    hooks: {
      beforeOperation: async ({ operation, item, context }) => {
        // Store conversationId and userId before deletion for socket event
        if (operation === 'delete' && item?.id) {
          try {
            const participant = await context.sudo().query.ConversationParticipant.findOne({
              where: { id: item.id },
              query: `
                id
                user {
                  id
                }
                conversation {
                  id
                }
              `,
            })
            // Store in context for afterOperation
            ;(context as any)._deletedParticipant = participant
          } catch (error) {
            console.error('Failed to fetch participant before deletion:', error)
          }
        }
      },
      afterOperation: async ({ operation, item, context }) => {
        if (operation === 'create' && item) {
          // Emit socket event when a participant is added
          try {
            const result = await context.query.ConversationParticipant.findOne({
              where: { id: item.id },
              query: `
                id
                user {
                  id
                  name
                  email
                }
                conversation {
                  id
                }
                joinedAt
              `,
            })

            if (result && result.conversation?.id) {
              // Query all participants for this conversation
              const conversation = await context.query.Conversation.findOne({
                where: { id: result.conversation.id },
                query: `
                  participants {
                    user {
                      id
                    }
                  }
                `,
              })

              const participantUserIds = conversation?.participants
                ?.map((p: any) => p.user?.id)
                .filter(Boolean) || []

              // Update the conversation participants cache
              updateConversationParticipants(result.conversation.id, participantUserIds)

              emitParticipantAdded(participantUserIds, result.conversation.id, {
                id: result.id,
                user: result.user,
                joinedAt: result.joinedAt,
              })
            }
          } catch (error) {
            console.error('Failed to emit participant added event:', error)
          }
        } else if (operation === 'delete' && (context as any)._deletedParticipant) {
          // Emit socket event when a participant is removed
          const deleted = (context as any)._deletedParticipant
          if (deleted?.conversation?.id) {
            // Query all remaining participants for this conversation
            const conversation = await context.query.Conversation.findOne({
              where: { id: deleted.conversation.id },
              query: `
                participants {
                  user {
                    id
                  }
                }
              `,
            })

            const participantUserIds = conversation?.participants
              ?.map((p: any) => p.user?.id)
              .filter(Boolean) || []

            // Update the conversation participants cache
            updateConversationParticipants(deleted.conversation.id, participantUserIds)

            emitParticipantRemoved(
              participantUserIds,
              deleted.conversation.id,
              deleted.id,
              deleted.user?.id || ''
            )
          }
        }
      },
    },
  }),

  Message: list({
    access: allowAll,
    fields: {
      content: text({ validation: { isRequired: true } }),
      sender: relationship({
        ref: 'User.messages',
        many: false,
      }),
      conversation: relationship({
        ref: 'Conversation.messages',
        many: false,
      }),
      createdAt: timestamp({
        defaultValue: { kind: 'now' },
      }),
      updatedAt: timestamp({
        defaultValue: { kind: 'now' },
        // @ts-ignore - updatedAt is a valid property but TypeScript types may not reflect it
        updatedAt: true,
      }),
    },
    hooks: {
      resolveInput: async ({ resolvedData, operation, context }) => {
        // Automatically set sender to current user
        if (operation === 'create' && context.session?.data?.id) {
          resolvedData.sender = { connect: { id: context.session.data.id } }
        }
        return resolvedData
      },
      afterOperation: async ({ operation, item, context }) => {
        // Update conversation's lastMessageAt when a message is created
        if (operation === 'create' && item) {
          await (context.db.Conversation as any).updateOne({
            where: { id: item.conversationId },
            data: {
              lastMessageAt: new Date(),
            },
          })

          // Emit Socket.io event for real-time message delivery
          try {
            // Query the message with relationships using GraphQL
            const result = await context.query.Message.findOne({
              where: { id: item.id },
              query: `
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
                }
              `,
            })

            if (result && result.conversation?.id) {
              // Query all participants for this conversation
              const conversation = await context.query.Conversation.findOne({
                where: { id: result.conversation.id },
                query: `
                  participants {
                    user {
                      id
                    }
                  }
                `,
              })

              const participantUserIds = conversation?.participants
                ?.map((p: any) => p.user?.id)
                .filter(Boolean) || []

              // Update the conversation participants cache for typing indicators
              updateConversationParticipants(result.conversation.id, participantUserIds)

              emitNewMessage(participantUserIds, {
                id: result.id,
                content: result.content,
                createdAt: result.createdAt,
                sender: result.sender
                  ? {
                      id: result.sender.id,
                      name: result.sender.name,
                      email: result.sender.email,
                    }
                  : null,
                conversationId: result.conversation.id,
              })
            }
          } catch (error) {
            // Log error but don't fail the message creation
            console.error('Failed to emit Socket.io message event:', error)
          }
        }
      },
    },
  }),
} satisfies Lists
