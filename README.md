# Demo Chat Application

A real-time chat application with support for 1-on-1 and group conversations. Features an iMessage-style user interface with instant message delivery, typing indicators, and persistent message history.

## Getting Started
   ```bash
   # one time setup
   npm install

   # start the development servers
   npm run dev
   ```

## About

This application enables authenticated users to:
- Send and receive messages in real-time
- Create and manage group conversations
- View conversation history
- See typing indicators and connection status

## Project Structure

Please note that this project is structuredlike a monorepo

```
packages/
├── backend/          # KeystoneJS backend with GraphQL API
└── frontend/         # Next.js frontend application
```

## Technology Stack

### Backend
- **KeystoneJS** - GraphQL API framework and data persistence
- **TypeScript** - Type-safe development
- **Socket.io** - Real-time WebSocket communication
- **SQLite** - Database (via KeystoneJS)

### Frontend
- **Next.js** - React framework with server-side rendering
- **React** - UI component library
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** - UI component library
- **Socket.io Client** - Real-time WebSocket client
- **GraphQL** - API query language
