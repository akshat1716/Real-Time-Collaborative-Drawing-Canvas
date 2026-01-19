# Real-Time Collaborative Drawing Canvas

A multi-user drawing application where multiple people can draw simultaneously on the same canvas with real-time synchronization.

## 🚀 Quick Start

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Installation & Setup

1. **Install dependencies for both client and server:**
   ```bash
   cd client && npm install
   cd ../server && npm install
   ```

2. **Start the server:**
   ```bash
   cd server
   npm run dev
   ```
   The server will run on `http://localhost:3000`

3. **Start the client (in a new terminal):**
   ```bash
   cd client
   npm run dev
   ```
   The client will run on `http://localhost:5173` (or another port if 5173 is taken)

4. **Open multiple browser windows/tabs** to test multi-user collaboration:
   - Navigate to `http://localhost:5173` in each window
   - Start drawing and see real-time updates from other users!

## 🎯 Features

### Drawing Tools
- **Brush**: Freehand drawing with customizable color, width, and opacity
- **Eraser**: Erase parts of the drawing using destination-out composite operation
- **Rectangle**: Draw rectangular shapes

### Real-time Collaboration
- **Live Drawing Sync**: See other users' drawings as they draw (not just after they finish)
- **Cursor Tracking**: Visual indicators showing where other users are currently positioned
- **User Management**: Each user gets a unique color and identifier
- **Conflict Resolution**: Handles simultaneous drawing from multiple users

### Canvas Operations
- **Global Undo/Redo**: Works across all users - when one user undoes, all users see the change
- **Clear Canvas**: Remove all drawings (broadcast to all users)
- **State Synchronization**: New users joining receive the full canvas state

## 🧪 Testing with Multiple Users

1. Open the application in multiple browser windows/tabs
2. Each window will have a unique user ID (shown in the console)
3. Start drawing in one window - you should see it appear in real-time in other windows
4. Try the following scenarios:
   - **Simultaneous Drawing**: Have two users draw at the same time
   - **Undo/Redo**: One user undoes - all users should see the change
   - **Clear Canvas**: One user clears - all canvases should clear
   - **Cursor Tracking**: Move your mouse - other users should see your cursor position

## 📁 Project Structure

```
collaborative-canvas/
├── client/                 # React + TypeScript frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── hooks/         # Custom React hooks
│   │   ├── services/      # Socket and state management
│   │   └── types/         # TypeScript type definitions
│   └── package.json
├── server/                 # Node.js + Socket.io backend
│   ├── src/
│   │   ├── server.ts      # Express + Socket.io server
│   │   ├── socketHandlers.ts  # WebSocket event handlers
│   │   ├── roomManager.ts # Room and state management
│   │   └── types/         # TypeScript type definitions
│   └── package.json
├── shared/                 # Shared type definitions
│   └── types.ts
├── README.md
└── ARCHITECTURE.md
```

## 🛠️ Technical Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Zustand (state management)
- **Backend**: Node.js, Express, Socket.io, TypeScript
- **Real-time**: WebSockets (Socket.io)
- **Canvas**: Native HTML5 Canvas API (no drawing libraries)

## ⚠️ Known Limitations

1. **No Persistence**: Canvas state is not persisted to a database - all state is lost on server restart
2. **Single Room**: Currently supports only one default room - multi-room support can be added
3. **No Authentication**: No user authentication or authorization
4. **Limited History**: Undo/redo history is not persisted
5. **No Image Export**: Cannot export canvas as image (can be added)
6. **Performance**: May experience lag with 10+ simultaneous users drawing heavily

## 🐛 Known Issues

- Cursor positions may occasionally lag on slower connections
- Very rapid drawing may cause some points to be dropped (throttling in place)
- Rectangle tool preview may flicker during drawing

## ⏱️ Time Spent

- **Initial Setup**: 2 hours
- **Core Drawing Logic**: 3 hours
- **Real-time Sync**: 4 hours
- **Undo/Redo Implementation**: 2 hours
- **Cursor Tracking**: 1 hour
- **Bug Fixes & Polish**: 2 hours
- **Documentation**: 1 hour

**Total**: ~15 hours

## 📝 Development Notes

- The canvas uses device pixel ratio for crisp rendering on high-DPI displays
- Drawing operations are throttled to 50ms for cursor updates to reduce network traffic
- Real-time preview uses a separate preview layer that's cleared when operations are committed
- Undo/redo uses a simple stack-based approach - more sophisticated OT (Operational Transform) could be implemented for better conflict resolution

## 🔧 Scripts

### Client
- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

### Server
- `npm run dev` - Start development server with hot reload
- `npm start` - Start production server

## 📄 License

ISC
