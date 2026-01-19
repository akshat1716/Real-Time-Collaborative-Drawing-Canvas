# Architecture Documentation

## Overview

This document describes the architecture, data flow, and technical decisions for the Real-Time Collaborative Drawing Canvas application.

## System Architecture

```
┌─────────────┐         WebSocket          ┌─────────────┐
│   Client 1  │◄─────────────────────────►│             │
└─────────────┘                             │   Server    │
                                            │  (Socket.io)│
┌─────────────┐                             │             │
│   Client 2  │◄─────────────────────────►│             │
└─────────────┘                             └─────────────┘
                                            │             │
┌─────────────┐                             │ RoomManager │
│   Client N  │◄─────────────────────────►│             │
└─────────────┘                             └─────────────┘
```

## Data Flow

### Drawing Operation Flow

```
User Draws → Local Preview → WebSocket Events → Server → Broadcast → Other Clients
     │                                                              │
     └──────────────────► Local Store (Zustand) ◄──────────────────┘
```

#### Detailed Flow:

1. **User starts drawing** (`mousedown`/`touchstart`)
   - `useDrawing` hook captures coordinates
   - Creates `DrawOperation` object with unique ID
   - Sets as `previewOperation` in Zustand store
   - Emits `draw-start` event to server

2. **User continues drawing** (`mousemove`/`touchmove`)
   - Points are accumulated in local state
   - `previewOperation` is updated with new points
   - Emits `draw-move` event to server (throttled)
   - Canvas re-renders with updated preview

3. **User finishes drawing** (`mouseup`/`touchend`)
   - Operation is committed to local `operations` array
   - Preview is cleared
   - Emits `draw-end` and `operation` events to server
   - Server saves operation and broadcasts to other clients

4. **Remote clients receive events**
   - `draw-start`: Creates remote preview in `remotePreviews` Map
   - `draw-move`: Updates remote preview with new points
   - `draw-end`: Clears remote preview
   - `operation`: Adds to local operations array (if not from self)

## WebSocket Protocol

### Client → Server Events

| Event | Payload | Description |
|-------|---------|-------------|
| `join-room` | `{ roomId, userId, userName }` | Join a drawing room |
| `draw-start` | `{ operationId, tool, x, y, color, width, opacity }` | Start of a drawing stroke |
| `draw-move` | `{ operationId, points[] }` | Update during drawing |
| `draw-end` | `{ operationId }` | End of drawing stroke |
| `operation` | `DrawOperation` | Complete operation to save |
| `cursor-move` | `{ x, y }` | Cursor position update |
| `undo` | `()` | Undo last operation |
| `redo` | `()` | Redo last undone operation |
| `clear-canvas` | `()` | Clear entire canvas |

### Server → Client Events

| Event | Payload | Description |
|-------|---------|-------------|
| `user-joined` | `{ userId, userName, color }` | New user joined room |
| `user-left` | `{ userId }` | User left room |
| `draw-start` | `{ operationId, tool, x, y, color, width, opacity }` | Remote user started drawing |
| `draw-move` | `{ operationId, points[] }` | Remote user drawing update |
| `draw-end` | `{ operationId }` | Remote user finished drawing |
| `operation` | `DrawOperation` | New operation committed |
| `cursor-update` | `{ userId, userName, color, x, y, timestamp }` | Remote cursor position |
| `full-sync` | `{ operations[], version }` | Full canvas state (on join) |
| `undo` | `()` | Undo operation (global) |
| `redo` | `()` | Redo operation (global) |
| `clear-canvas` | `()` | Canvas cleared (global) |

## State Management

### Client State (Zustand Store)

```typescript
{
  tool: 'brush' | 'eraser' | 'rectangle',
  color: string,
  width: number,
  opacity: number,
  operations: DrawOperation[],        // Committed operations
  previewOperation: DrawOperation | null,  // Local preview
  remotePreviews: Map<string, DrawOperation>  // Remote user previews
}
```

### Server State (RoomManager)

```typescript
Room {
  id: string,
  users: Map<userId, { id, name, color }>,
  operations: DrawOperation[],        // Canvas history
  undoneOperations: DrawOperation[],  // Redo stack
  cursors: Map<userId, CursorPosition>
}
```

## Undo/Redo Strategy

### Approach: Stack-Based with Server Authority

1. **Undo Flow:**
   - Client sends `undo` event to server
   - Server pops last operation from `operations` array
   - Server pushes to `undoneOperations` stack
   - Server broadcasts `undo` to all clients
   - All clients remove last operation from their local state

2. **Redo Flow:**
   - Client sends `redo` event to server
   - Server pops from `undoneOperations` stack
   - Server pushes back to `operations` array
   - Server broadcasts the operation via `operation` event
   - All clients add the operation back

### Conflict Resolution

- **Server is source of truth**: All state changes go through server
- **Optimistic updates**: Local previews for immediate feedback
- **Event ordering**: Operations have timestamps for ordering
- **Simple approach**: Last-write-wins for simultaneous operations

**Limitations:**
- No Operational Transform (OT) - conflicts may cause minor inconsistencies
- No CRDT (Conflict-free Replicated Data Types) - simpler but less robust
- Works well for low-concurrency scenarios (< 10 simultaneous users)

## Performance Decisions

### 1. Canvas Rendering

**Decision**: Full redraw on every state change

**Rationale**:
- Simpler implementation
- Canvas operations are fast for typical drawing sizes
- No need to track dirty regions
- Works well for < 1000 operations

**Optimization**: Uses `requestAnimationFrame` implicitly via React effects

### 2. Event Throttling

**Decision**: Throttle cursor updates to 50ms, drawing events not throttled

**Rationale**:
- Cursor updates are frequent but not critical
- Drawing events need to be smooth for real-time feel
- Reduces network traffic for cursor movements

### 3. Point Optimization

**Decision**: Store all points, no path simplification

**Rationale**:
- Simpler implementation
- Better quality for smooth curves
- Can add simplification later if needed
- Memory usage acceptable for typical drawings

### 4. Device Pixel Ratio

**Decision**: Scale canvas by device pixel ratio for crisp rendering

**Rationale**:
- High-DPI displays (Retina) need 2x or 3x scaling
- Prevents blurry rendering
- Standard practice for canvas applications

### 5. State Synchronization

**Decision**: Full state sync on join, incremental updates during session

**Rationale**:
- New users need complete canvas state
- Incremental updates are efficient during active drawing
- `full-sync` event provides complete state snapshot

## Canvas Operations

### Drawing Implementation

All drawing uses native Canvas API:

```typescript
// Brush/Eraser
ctx.beginPath();
ctx.moveTo(points[0].x, points[0].y);
for (let i = 1; i < points.length; i++) {
  ctx.lineTo(points[i].x, points[i].y);
}
ctx.stroke();

// Rectangle
ctx.strokeRect(start.x, start.y, width, height);

// Eraser (uses composite operation)
ctx.globalCompositeOperation = 'destination-out';
```

### Eraser Tool

Uses `destination-out` composite operation instead of white color:
- Properly erases regardless of background
- Works with any color underneath
- More accurate than drawing white

## Real-time Drawing Preview

### Local Preview
- Shown immediately as user draws
- Stored in `previewOperation` state
- Cleared when drawing ends

### Remote Preview
- Shown for other users' active drawings
- Stored in `remotePreviews` Map (keyed by operationId)
- Updated on `draw-move` events
- Cleared on `draw-end` or `operation` events

### Rendering Order
1. Committed operations (from `operations` array)
2. Local preview (if drawing)
3. Remote previews (other users drawing)

## Room Management

### Room Structure
- Each room maintains its own state
- Currently only "default" room is used
- Can be extended for multi-room support

### User Management
- Users assigned unique colors on join
- User info stored in room's `users` Map
- Cursor positions tracked per user
- Cleanup on disconnect

## Error Handling

### Client-Side
- Socket connection errors logged to console
- Graceful degradation if server unavailable
- Error boundary catches React errors

### Server-Side
- Basic error logging
- Socket errors don't crash server
- Room state persists during errors

## Security Considerations

### Current State (Development)
- No authentication
- No authorization
- CORS allows all origins
- No rate limiting

### Production Recommendations
- Add JWT authentication
- Implement rate limiting
- Validate all input data
- Sanitize user names
- Use HTTPS/WSS
- Add room access controls

## Scalability

### Current Limitations
- Single server instance
- In-memory state (lost on restart)
- No horizontal scaling

### Future Improvements
- Redis for shared state
- Database persistence
- Horizontal scaling with Socket.io adapter
- Load balancing
- CDN for static assets

## Testing Strategy

### Manual Testing
- Multiple browser windows
- Different network conditions
- Rapid drawing to test throttling
- Simultaneous operations

### Automated Testing (Not Implemented)
- Unit tests for drawing logic
- Integration tests for WebSocket events
- E2E tests for collaboration scenarios

## Future Enhancements

1. **Operational Transform**: Better conflict resolution
2. **Persistence**: Save canvas state to database
3. **Image Export**: Download canvas as PNG/JPG
4. **More Tools**: Circle, line, text, etc.
5. **Layers**: Multiple drawing layers
6. **History Timeline**: Visual undo/redo history
7. **User Presence**: Show who's online
8. **Chat**: Text communication
9. **Multi-room**: Support multiple drawing rooms
10. **Mobile Optimization**: Better touch handling
