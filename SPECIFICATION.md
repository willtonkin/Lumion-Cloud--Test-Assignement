# Chat Application - Design Specification

## Executive Summary

This document outlines the design specification for a production-ready chat application that enables real-time messaging between users through 1-on-1 and group conversations. The application will feature an iMessage-style user interface, providing an intuitive and familiar messaging experience.

The application expands upon the original test assignment requirements by implementing a full-featured chat system with support for multiple conversation types, real-time message delivery, and a polished user experience suitable for production deployment.

**Scope**: The application will support authenticated users engaging in private 1-on-1 conversations and group conversations with multiple participants. All messaging will occur in real-time with immediate delivery to all active participants.

## Requirements Analysis

### Functional Requirements

#### Chat Conversation Types

1. **1-on-1 Conversations**
   - Two participants only
   - Private messaging between two authenticated users
   - Automatic conversation creation when a user initiates contact with another user

2. **Group Conversations**
   - Three or more participants
   - Named or unnamed group conversations
   - Participant management (add/remove participants)
   - Group conversation metadata (name, avatar, participant list)

#### Core Messaging Capabilities

1. **Message Creation and Delivery**
   - Users can compose and send text messages
   - Messages are delivered in real-time to all active participants
   - Messages are persisted for historical access
   - Message ordering is maintained chronologically

2. **Message History**
   - Users can view complete conversation history
   - Historical messages are loaded on demand (pagination)
   - Messages are associated with their sender and timestamp

3. **Real-Time Features**
   - Typing indicators show when other participants are composing messages
   - New messages appear immediately without page refresh
   - Connection status awareness for all participants

#### User Management

1. **Authentication**
   - User authentication is required to access the application
   - User sessions are maintained across browser sessions
   - Users can identify themselves and see other authenticated users

2. **User Presence**
   - Users can see which conversations they are part of
   - Users can see conversation participants
   - User activity indicators (typing, online status)

### Non-Functional Requirements

#### Real-Time Communication Requirements

- Messages must be delivered to all active participants within sub-second latency
- Real-time updates must work reliably across different network conditions
- Connection failures must be handled gracefully with automatic reconnection
- Multiple users must be able to interact simultaneously without conflicts

#### User Experience Requirements

- **iMessage-Style Design Principles**:
  - Clean, minimalist interface
  - Distinct visual styling for sent vs. received messages
  - Smooth animations and transitions
  - Intuitive conversation list and message thread views
  - Responsive design for various screen sizes

#### Production-Ready Considerations

1. **Scalability**
   - System must support multiple concurrent users and conversations
   - Architecture must allow for horizontal scaling
   - Database queries must be optimized for performance

2. **Reliability**
   - Message delivery must be guaranteed (at-least-once delivery)
   - System must handle partial failures gracefully
   - Data must be persisted reliably

3. **Performance**
   - Initial page load should be optimized
   - Message history loading should use pagination
   - Real-time updates should not degrade user experience

4. **Security**
   - User authentication and authorization
   - Secure communication channels
   - Data privacy and access control

## User Experience Design

### User Flows and Interactions

#### Starting a New Conversation

1. User views conversation list
2. User selects "New Conversation" or clicks on a contact
3. For 1-on-1: System creates or opens existing conversation with selected user
4. For group: User selects multiple participants and creates group conversation
5. User is taken to message thread view

#### Sending a Message

1. User is in a conversation thread view
2. User types message in input field
3. As user types, typing indicator is shown to other participants
4. User sends message (Enter key or send button)
5. Message appears immediately in user's view (optimistic update)
6. Message is delivered to all other participants in real-time
7. Message status is updated (sending → sent → delivered)

#### Receiving Messages

1. User is viewing a conversation
2. New message arrives via real-time subscription
3. Message appears in conversation thread
4. Visual indicator (notification, sound, or visual highlight) alerts user
5. Conversation list updates with latest message preview

#### Managing Group Conversations

1. User views group conversation details
2. User can add participants (if permitted)
3. User can remove participants (if permitted)
4. User can update group name and metadata
5. Changes are reflected in real-time to all participants

### Interface Design Principles

#### iMessage Aesthetic

- **Color Scheme**: 
  - Sent messages: Blue bubbles (typically #007AFF or similar)
  - Received messages: Light gray bubbles (typically #E5E5EA or similar)
  - Background: Clean white or light gray
  - Text: High contrast, readable fonts

- **Typography**:
  - Clean, readable sans-serif font
  - Appropriate font sizes for readability
  - Timestamp styling that is subtle but accessible

- **Layout**:
  - Conversation list: Left-aligned list with participant names, last message preview, and timestamp
  - Message thread: Full-width view with messages aligned left (received) and right (sent)
  - Input area: Fixed at bottom with clean input field and send button

- **Interactions**:
  - Smooth scrolling behavior
  - Subtle animations for message appearance
  - Hover states and visual feedback
  - Touch-friendly targets for mobile considerations

### Key UI Components

1. **Conversation List View**
   - List of all user's conversations
   - Shows participant names (or group name)
   - Last message preview
   - Timestamp of last message
   - Unread indicator (if applicable)
   - Active/highlighted state for current conversation

2. **Message Thread View**
   - Header with conversation participants/name
   - Scrollable message area
   - Message bubbles (sent vs. received styling)
   - Timestamps for messages
   - Typing indicator area
   - Message input field at bottom
   - Send button

3. **Message Bubble Component**
   - Distinct styling for sent (right-aligned, blue) vs. received (left-aligned, gray)
   - Message text content
   - Timestamp display
   - Smooth appearance animation

4. **Typing Indicator**
   - Shows when other participants are typing
   - Animated dots or text indicator
   - Appears above message input area

### User Scenarios

#### Scenario 1: Two Users Having a Conversation

Alice and Bob are both logged into the application. Alice opens a conversation with Bob and sends a message. Bob receives the message in real-time and sees Alice's typing indicator when she is composing. Bob replies, and Alice sees the message immediately.

#### Scenario 2: Group Conversation

Three users (Alice, Bob, and Charlie) are in a group conversation. Alice sends a message. Both Bob and Charlie receive it simultaneously in real-time. Bob starts typing, and both Alice and Charlie see the typing indicator. Bob sends his reply, and all participants see it immediately.

#### Scenario 3: Reconnecting After Network Loss

Alice is in a conversation when her network connection is lost. The application detects the disconnection and shows a connection status indicator. When connection is restored, the application automatically reconnects and syncs any missed messages.

## System Architecture

### High-Level Architecture

The application follows an integrated architecture using Next.js with KeystoneJS integrated following the [Next.js Pages Directory pattern](https://github.com/keystonejs/keystone/tree/main/examples/framework-nextjs-pages-directory). The frontend and backend are combined in a single Next.js application, with KeystoneJS providing the GraphQL API, data persistence, and real-time subscription capabilities.

```mermaid
graph TB
    subgraph NextJS["Next.js Application"]
        subgraph Frontend["Frontend Layer"]
            Pages[Next.js Pages]
            UI[React UI Components]
            GraphQLClient[GraphQL Client]
            WebSocketClient[WebSocket Client]
        end
        
        subgraph Backend["Backend Layer"]
            API[Next.js API Routes]
            KeystoneAPI[KeystoneJS GraphQL API]
            SubscriptionServer[GraphQL Subscription Server]
            AuthService[NextAuth.js]
            BusinessLogic[KeystoneJS Lists & Hooks]
        end
    end
    
    subgraph Data["Data Layer"]
        Database[(PostgreSQL Database)]
    end
    
    Pages --> UI
    UI --> GraphQLClient
    UI --> WebSocketClient
    GraphQLClient -->|HTTP| KeystoneAPI
    WebSocketClient -->|WebSocket| SubscriptionServer
    API --> KeystoneAPI
    KeystoneAPI --> AuthService
    KeystoneAPI --> BusinessLogic
    SubscriptionServer --> BusinessLogic
    BusinessLogic --> Database
    
    style NextJS fill:#e1f5ff
    style Data fill:#e8f5e9
```

### Component Interactions and Data Flow

#### Message Sending Flow

1. User composes message in UI
2. UI sends GraphQL mutation to backend
3. Backend validates request and user permissions
4. Backend persists message to database
5. Backend publishes message event to subscription system
6. All subscribed clients receive message via WebSocket
7. UI updates for all active participants

#### Real-Time Subscription Flow

1. User opens a conversation
2. Frontend establishes WebSocket connection
3. Frontend subscribes to conversation-specific GraphQL subscription
4. Backend registers subscription for that conversation
5. When new messages arrive, backend publishes to all subscribers
6. Frontend receives update and updates UI

#### Authentication Flow

1. User provides credentials
2. Frontend sends authentication request
3. Backend validates credentials
4. Backend creates session and returns token
5. Frontend stores session token
6. Subsequent requests include authentication token
7. Backend validates token for each request

### Core System Boundaries and Responsibilities

#### Next.js Application Responsibilities

- **Frontend Layer (Next.js Pages & Components)**:
  - User interface rendering and interaction
  - Server-side rendering and static generation
  - GraphQL query and mutation execution
  - WebSocket subscription management
  - Local state management
  - Optimistic UI updates
  - Error handling and user feedback
  - Connection state management

- **Backend Layer (KeystoneJS Integration)**:
  - GraphQL API implementation via KeystoneJS
  - Authentication and authorization (NextAuth.js)
  - Business logic and validation (KeystoneJS Lists and Hooks)
  - Message routing and delivery
  - Real-time subscription management (GraphQL Subscriptions)
  - Data persistence (KeystoneJS database layer)
  - WebSocket connection management

#### Data Layer Responsibilities

- Reliable data storage
- Transaction management
- Query optimization
- Data consistency guarantees

### Real-Time Communication Architecture

The real-time communication is implemented using GraphQL Subscriptions over WebSocket connections:

1. **Connection Establishment**: Clients establish persistent WebSocket connections to the subscription server
2. **Subscription Management**: Clients subscribe to specific conversations they are viewing
3. **Event Publishing**: When events occur (new message, typing indicator), the backend publishes to relevant subscriptions
4. **Message Delivery**: Subscribed clients receive updates in real-time
5. **Connection Resilience**: Automatic reconnection and message synchronization on reconnection

## Data Model

### Conceptual Data Model

The data model consists of four core entities with well-defined relationships:

```mermaid
erDiagram
    User ||--o{ ConversationParticipant : participates
    Conversation ||--o{ ConversationParticipant : has
    Conversation ||--o{ Message : contains
    User ||--o{ Message : sends
    
    User {
        string id
        string email
        string name
        datetime createdAt
        datetime updatedAt
    }
    
    Conversation {
        string id
        string name
        string type
        datetime createdAt
        datetime updatedAt
        datetime lastMessageAt
    }
    
    ConversationParticipant {
        string id
        string userId
        string conversationId
        datetime joinedAt
        datetime lastReadAt
    }
    
    Message {
        string id
        string conversationId
        string senderId
        string content
        datetime createdAt
        datetime updatedAt
    }
```

### Core Data Entities

#### User

Represents an authenticated user of the system.

- **id**: Unique identifier
- **email**: User's email address (for authentication)
- **name**: Display name
- **createdAt**: Account creation timestamp
- **updatedAt**: Last update timestamp

#### Conversation

Represents a chat conversation (either 1-on-1 or group).

- **id**: Unique identifier
- **name**: Conversation name (optional for 1-on-1, required/optional for groups)
- **type**: Enum indicating "one_on_one" or "group"
- **createdAt**: Conversation creation timestamp
- **updatedAt**: Last update timestamp
- **lastMessageAt**: Timestamp of most recent message (for sorting)

#### ConversationParticipant

Junction entity linking users to conversations (many-to-many relationship).

- **id**: Unique identifier
- **userId**: Reference to User
- **conversationId**: Reference to Conversation
- **joinedAt**: When user joined the conversation
- **lastReadAt**: Timestamp of last message read by this participant

#### Message

Represents a message sent within a conversation.

- **id**: Unique identifier
- **conversationId**: Reference to Conversation
- **senderId**: Reference to User who sent the message
- **content**: Message text content
- **createdAt**: Message creation timestamp
- **updatedAt**: Last update timestamp (if message was edited)

### Data Relationships and Constraints

1. **User-Conversation Relationship**: Many-to-many through ConversationParticipant
   - A user can participate in multiple conversations
   - A conversation has multiple participants (minimum 2)

2. **Conversation-Message Relationship**: One-to-many
   - A conversation contains many messages
   - Each message belongs to exactly one conversation

3. **User-Message Relationship**: Many-to-one
   - A user can send many messages
   - Each message has exactly one sender

4. **Constraints**:
   - 1-on-1 conversations must have exactly 2 participants
   - Group conversations must have 3 or more participants
   - Messages cannot be created without a valid conversation and sender
   - Users must be participants in a conversation to send messages to it

## Technology Stack

### Application Framework

- **Next.js**: Full-stack React framework with integrated frontend and backend capabilities
- **TypeScript**: Type-safe JavaScript for improved developer experience and code quality
- **KeystoneJS**: GraphQL API framework and data persistence layer, integrated with Next.js following the [Next.js Pages Directory pattern](https://github.com/keystonejs/keystone/tree/main/examples/framework-nextjs-pages-directory)

### Frontend

- **React**: Component-based UI framework (via Next.js)
- **Next.js Pages**: Server-side rendering and routing
- **GraphQL Client**: Apollo Client or similar for GraphQL operations
- **WebSocket Client**: For real-time subscriptions (typically part of GraphQL client)
- **Styling**: Modern CSS approach (CSS Modules, Tailwind CSS, or styled-components) to achieve iMessage aesthetic

### Backend

- **KeystoneJS**: GraphQL API framework integrated within Next.js application
- **Node.js**: Runtime environment
- **GraphQL**: API query language and runtime (via KeystoneJS)
- **WebSocket**: Real-time communication protocol (via GraphQL Subscriptions in KeystoneJS)
- **PostgreSQL**: Relational database for persistent data storage

### Authentication

- **NextAuth.js**: Authentication library for user session management, integrated with Next.js
- **Session Management**: Secure session handling with token-based authentication

### Rationale

- **Next.js + KeystoneJS Integration**: Combines frontend and backend in a single application, following KeystoneJS recommended patterns for Next.js integration. This approach simplifies deployment and development while maintaining clear separation of concerns within the application structure.
- **KeystoneJS**: Aligns with assignment suggestions and provides GraphQL API, data persistence, and subscription support out of the box, seamlessly integrated with Next.js
- **GraphQL**: Enables efficient data fetching and real-time subscriptions in a single protocol
- **PostgreSQL**: Production-ready database with strong consistency guarantees and scalability
- **React + TypeScript**: Modern, type-safe full-stack development with Next.js providing both frontend and API capabilities

## Design Decisions

### Integrated Next.js and KeystoneJS Application

**Decision**: Combine frontend and backend into a single Next.js application with KeystoneJS integrated following the [Next.js Pages Directory pattern](https://github.com/keystonejs/keystone/tree/main/examples/framework-nextjs-pages-directory).

**Rationale**: 
- Simplifies development and deployment with a single codebase
- Leverages Next.js full-stack capabilities for both frontend and API routes
- KeystoneJS integration pattern provides clear structure for combining GraphQL API with Next.js pages
- Maintains separation of concerns through Next.js application structure (pages, API routes, KeystoneJS configuration)
- Reduces complexity of managing separate projects while maintaining modular architecture
- Enables server-side rendering and API routes within the same application

### GraphQL for All Data Operations

**Decision**: Use GraphQL for queries, mutations, and subscriptions.

**Rationale**:
- Single protocol for all data operations simplifies client implementation
- GraphQL subscriptions provide built-in real-time capabilities
- Efficient data fetching with client-specified fields
- Strong typing and schema definition

### PostgreSQL for Data Persistence

**Decision**: Use PostgreSQL database.

**Rationale**:
- Production-ready with strong ACID guarantees
- Excellent performance for concurrent read/write operations
- Robust support for complex queries and relationships
- Scalability options for future growth

### Real-Time via GraphQL Subscriptions

**Decision**: Implement real-time features using GraphQL Subscriptions over WebSocket.

**Rationale**:
- Native support in KeystoneJS
- Consistent with GraphQL API approach
- Efficient subscription model (subscribe to specific conversations)
- Automatic reconnection and error handling capabilities

### Authentication Required

**Decision**: Require user authentication for all application access.

**Rationale**:
- Production-ready applications require user identification
- Enables proper authorization and access control
- Allows for user-specific features and data isolation
- NextAuth.js provides secure, well-tested authentication patterns

### iMessage-Style UI Design

**Decision**: Implement iMessage-style visual design and interaction patterns.

**Rationale**:
- Familiar user experience reduces learning curve
- Polished, professional appearance
- Clear visual distinction between sent and received messages
- Proven UX patterns that users understand intuitively

### Optimistic UI Updates

**Decision**: Implement optimistic UI updates for message sending.

**Rationale**:
- Provides immediate feedback to users
- Improves perceived performance
- Handles network latency gracefully
- Can be rolled back if message send fails

## Acceptance Criteria

### Core Functionality

1. **User Authentication**
   - ✅ Users can create accounts and log in
   - ✅ User sessions persist across browser sessions
   - ✅ Unauthenticated users cannot access the application

2. **1-on-1 Conversations**
   - ✅ Users can initiate conversations with other users
   - ✅ System creates or opens existing 1-on-1 conversation
   - ✅ Users can send and receive messages in 1-on-1 conversations
   - ✅ Messages are delivered in real-time to the other participant

3. **Group Conversations**
   - ✅ Users can create group conversations with 3+ participants
   - ✅ Users can add participants to group conversations
   - ✅ Users can remove participants from group conversations (with appropriate permissions)
   - ✅ Messages sent to group conversations are delivered to all participants in real-time

4. **Real-Time Messaging**
   - ✅ Messages appear immediately for all active participants without page refresh
   - ✅ Typing indicators are shown when participants are composing messages
   - ✅ Real-time updates work reliably across network conditions
   - ✅ Connection failures are handled with automatic reconnection

5. **Message History**
   - ✅ Users can view complete conversation history
   - ✅ Historical messages are loaded efficiently (pagination)
   - ✅ Messages are displayed in chronological order
   - ✅ Message history persists across sessions

### User Experience

1. **iMessage-Style Interface**
   - ✅ Sent messages appear as blue bubbles, right-aligned
   - ✅ Received messages appear as gray bubbles, left-aligned
   - ✅ Conversation list displays participant names and last message preview
   - ✅ Message thread view provides clear message organization
   - ✅ Interface is visually polished and responsive

2. **Real-Time Indicators**
   - ✅ Typing indicators appear when participants are typing
   - ✅ Connection status is visible to users
   - ✅ Message delivery status is clear

### Production Readiness

1. **Performance**
   - ✅ Application loads quickly on initial visit
   - ✅ Message history loads efficiently with pagination
   - ✅ Real-time updates do not degrade performance
   - ✅ Multiple concurrent users can use the system simultaneously

2. **Reliability**
   - ✅ Messages are reliably delivered to all participants
   - ✅ System handles network failures gracefully
   - ✅ Data is persisted reliably
   - ✅ No message loss under normal operating conditions

3. **Scalability**
   - ✅ System supports multiple concurrent users
   - ✅ Multiple conversations can be active simultaneously
   - ✅ Database queries are optimized for performance

## Non-Functional Requirements

### Performance

- **Initial Load Time**: Application should load within 2 seconds on standard broadband connection
- **Message Delivery Latency**: Messages should be delivered to all participants within 500ms under normal network conditions
- **History Loading**: Message history should load in paginated chunks, with initial load showing most recent 50 messages
- **Concurrent Users**: System should support at least 100 concurrent users without performance degradation

### Scalability

- **Horizontal Scaling**: Architecture should allow for horizontal scaling of backend services
- **Database Performance**: Database queries should be optimized with appropriate indexes
- **Connection Management**: WebSocket connections should be managed efficiently to support many concurrent connections

### Security

- **Authentication**: All API endpoints require valid authentication
- **Authorization**: Users can only access conversations they are participants in
- **Data Privacy**: User data and messages are only accessible to authorized participants
- **Secure Communication**: All communication should use secure protocols (HTTPS, WSS)

### Reliability

- **Message Delivery**: At-least-once message delivery guarantee
- **Data Persistence**: All messages are persisted before delivery confirmation
- **Error Handling**: System gracefully handles errors and provides user feedback
- **Connection Resilience**: Automatic reconnection with message synchronization on reconnection

### Usability

- **Responsive Design**: Interface works well on various screen sizes
- **Accessibility**: Interface follows accessibility best practices
- **Error Messages**: Clear, actionable error messages for users
- **Loading States**: Appropriate loading indicators during data fetching

## Document Version

**Version**: 1.0  
**Last Updated**: 2026  
**Status**: Draft

